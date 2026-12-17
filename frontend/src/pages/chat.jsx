import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ArrowUp, Loader2 } from 'lucide-react';
import { sendChatMessage } from '../services/chatApi';
import { registrerFood } from '../services/mealsApi';
import './Chat.css';

function parseTotalsBlock(totalsMarkdown = '') {
  const lines = totalsMarkdown
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let calories = '';
  const macros = [];

  for (const line of lines) {
    const clean = line.replace(/^[-*]\s*/, '').replace(/\*\*/g, '').trim();
    if (!clean) continue;

    if (!calories && /kcal|calor/i.test(clean) && !clean.includes(':')) {
      calories = clean;
      continue;
    }

    const match = clean.match(/^([^:]+):\s*(.+)$/);
    if (match) {
      macros.push({
        label: match[1].trim(),
        value: match[2].trim(),
      });
    } else if (!calories) {
      calories = clean;
    } else {
      macros.push({ label: '', value: clean });
    }
  }

  return { calories, macros };
}

function AssistantMessageContent({ content, userPrompt, onSaveMeal }) {
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const splitMatch = content.match(/\n###\s*Total(?:es[^\n]*)?\n([\s\S]*)$/i);

  if (!splitMatch) {
    return (
      <div className="breakdown-plain">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    );
  }

  const breakdownText = content.slice(0, splitMatch.index).trim();
  const totalsRaw = splitMatch[1] || '';
  const { calories, macros } = parseTotalsBlock(totalsRaw);

  const options = [
    { id: "desayuno", label: "Breakfast" },
    { id: "comida", label: "Lunch" },
    { id: "cena", label: "Dinner" },
  ];

  const extractNumber = (text = '') => {
    const match = String(text).match(/[\d.]+/);
    return match ? Number(match[0]) : 0;
  };

  const findMacro = (keywords) => {
    const item = macros.find((m) =>
      keywords.some((kw) => m.label.toLowerCase().includes(kw))
    );
    return item ? extractNumber(item.value) : 0;
  };

  const handleSaveClick = async () => {
    if (!selectedMeal || !onSaveMeal) return;
    setIsSaving(true);

    // Extrae gramos si el usuario escribió algo como "150g de arroz"
    const grMatch = userPrompt?.match(/(\d+(?:\.\d+)?)\s*g/i);
    const gr = grMatch ? Number(grMatch[1]) : 100;

    // Construimos el objeto exacto que pide tu controlador saveMealEntry:
    const mealPayload = {
      name_food: userPrompt || 'Comida registrada',
      kcal: extractNumber(calories) || findMacro(['calor', 'kcal', 'energ']),
      protein: findMacro(['prote', 'protein']),
      fats: findMacro(['grasa', 'fat', 'lípido']),
      carbs: findMacro(['carbo', 'carb']),
      fiber: findMacro(['fibra', 'fiber']),
      gr,
      state_food: 'cooked',
      date: new Date().toLocaleDateString('en-CA'), // "YYYY-MM-DD"
      meal_type: selectedMeal, // "desayuno", "comida" o "cena"
    };

    try {
      await onSaveMeal(mealPayload);
      alert('¡Comida guardada con éxito!');
    } catch (err) {
      console.error(err);
      alert('Error al guardar: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="nutrition-reply">
      <div className="breakdown-plain">
        <ReactMarkdown>{breakdownText}</ReactMarkdown>
      </div>

      {(calories || macros.length > 0) && (
        <section className="totals-card" aria-label="Totales de la comida">
          <div className="totals-title">Totales de la comida</div>
          {calories && <div className="totals-calories">{calories}</div>}
          {macros.length > 0 && (
            <div
              className="totals-grid"
              style={{
                gridTemplateColumns: `repeat(${Math.min(macros.length, 3)}, minmax(0, 1fr))`,
              }}
            >
              {macros.map((m, idx) => (
                <div key={`${m.label}-${idx}`} className="totals-macro-item">
                  <div className="totals-macro-value">{m.value}</div>
                  {m.label && <div className="totals-macro-label">{m.label}</div>}
                </div>
              ))}
            </div>
          )}
          <div className='saveButtons'>
            {options.map((option) => (
              <button key={option.id} type='button' className={`btn-opcion ${selectedMeal === option.id ? "activo" : ""}`} onClick={() => setSelectedMeal(option.id)}>
                {option.label}
              </button>
            ))}
            <button type='button' className='boton-derecha btn-save' disabled={!selectedMeal || isSaving} onClick={handleSaveClick}>{isSaving ? 'Saving...' : 'Save'}</button>
          </div>
        </section>
      )}
    </div>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  // Ajusta la altura del textarea automáticamente hasta 120px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
    };
    const assistantPlaceholderId = crypto.randomUUID();
    const updatedMessages = [...messages, userMessage];

    setMessages([
      ...updatedMessages,
      { id: assistantPlaceholderId, role: 'assistant', content: '' },
    ]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const payloadMessages = updatedMessages.map(({ role, content }) => ({
      role,
      content,
    }));

    try {
      const assistantResponse = await sendChatMessage(
        payloadMessages,
        controller.signal
      );

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantPlaceholderId
            ? { ...msg, content: assistantResponse }
            : msg
        )
      );
    } catch (error) {
      if (error.name === 'AbortError') return;
      console.error(error);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantPlaceholderId
            ? {
                ...msg,
                content: 'No pude conectar con el servidor. Intenta de nuevo.',
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const navigate = useNavigate();

  return (
    <div className="app">
      <div style={{display: "flex", justifyContent: "end"}}>
        <button className='buttonDate' onClick={() => navigate("/summary")}>
          Summary →
        </button>
      </div>
      <main className="messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <h1>Macro Tracker</h1>
            <p>Escribe un alimento y su cantidad</p>
            <button
              type="button"
              className="empty-state-chip"
              onClick={() => setInput('150g de avena cruda y 2 huevos cocidos')}
            >
              150g de avena cruda y 2 huevos cocidos
            </button>
          </div>
        )}

        {messages.map((msg, index) => {
          const previousUserMsg =
            msg.role === 'assistant' && index > 0 ? messages[index - 1]?.content : '';

          return (
            <div key={msg.id} className={`bubble-row ${msg.role}`}>
              <div className="bubble">
                {msg.content ? (
                  <AssistantMessageContent
                    content={msg.content}
                    userPrompt={previousUserMsg}
                    onSaveMeal={registrerFood}
                  />
                ) : (
                  <span className="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </main>

      <form className="composer" onSubmit={handleSubmit}>
        <div className="composer-pill">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ej. 150g de arroz blanco cocido..."
            disabled={isLoading}
            className="composer-input"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="send-button"
            aria-label="Enviar"
          >
            {isLoading ? (
              <Loader2 size={18} className="spin" />
            ) : (
              <ArrowUp size={18} strokeWidth={2.5} />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}