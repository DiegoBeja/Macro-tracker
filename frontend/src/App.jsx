import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { ArrowUp, Loader2 } from 'lucide-react';
import { sendChatMessage } from './services/chatApi';
import './App.css';

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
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

    // El backend solo toma en cuenta los últimos mensajes para el parser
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

  return (
    <div className="app">
      <main className="messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <p>Escribe un alimento y su cantidad</p>
            <p className="empty-state-example">150g de avena cruda</p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`bubble-row ${msg.role}`}>
            <div className="bubble">
              {msg.content ? (
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              ) : (
                <span className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </span>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </main>

      <form className="composer" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="150g de avena cruda..."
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
            <ArrowUp size={18} />
          )}
        </button>
      </form>
    </div>
  );
}