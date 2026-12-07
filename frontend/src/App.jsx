import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { ArrowUp, Loader2 } from 'lucide-react';
import './App.css';

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Auto-scroll al final del chat cuando llega un mensaje nuevo
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    // Mensaje temporal de la IA para ir llenándolo con streaming
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch(`/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      if (!response.ok) throw new Error('Error en el servidor');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantResponse = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        assistantResponse += chunk;

        // Actualiza progresivamente el último mensaje (IA)
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = {
            role: 'assistant',
            content: assistantResponse,
          };
          return newMessages;
        });
      }
    } catch (error) {
      console.error(error);
      // Reemplaza la burbuja vacía en vez de dejarla y agregar una nueva
      setMessages((prev) => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = {
          role: 'assistant',
          content: 'No pude conectar con el servidor. Intenta de nuevo.',
        };
        return newMessages;
      });
    } finally {
      setIsLoading(false);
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

        {messages.map((msg, index) => (
          <div key={index} className={`bubble-row ${msg.role}`}>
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
          {isLoading ? <Loader2 size={18} className="spin" /> : <ArrowUp size={18} />}
        </button>
      </form>
    </div>
  );
}