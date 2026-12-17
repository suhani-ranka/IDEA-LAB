import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bot, Send, X, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_QUESTIONS = [
  'What should I order today?',
  'Suggest something under ₹300',
  'What are the most popular dishes?',
  'Do you have vegetarian options?',
  'Which dessert would you recommend?',
  'How long will I have to wait?',
  'How can I book a table?',
  'How do I check my queue position?',
];

export default function AIAssistantWidget() {
  const { customerToken } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hello! I'm DINEZY's AI Smart Dining Assistant. Ask me for live dish recommendations, vegetarian options, budget picks under ₹300, current wait times, or table booking help.",
      dishes: [],
      actions: [],
    },
  ]);

  const scrollRef = useRef(null);

  // Detect if guest is currently on a QR table route
  const qrMatch = location.pathname.match(/^\/qr-menu\/([^/]+)/);
  const activeTableNumber = qrMatch ? qrMatch[1] : null;

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('dinezy:open-assistant', handler);
    return () => window.removeEventListener('dinezy:open-assistant', handler);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  // Hide on owner dashboard routes
  if (location.pathname.startsWith('/owner')) {
    return null;
  }

  const sendQuestion = async (questionText) => {
    const q = (questionText || input).trim();
    if (!q || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await apiRequest('/api/ai/assistant', {
        method: 'POST',
        token: customerToken,
        body: { message: q, tableNumber: activeTableNumber },
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          dishes: res.recommendedDishes || [],
          actions: res.quickActions || [],
          engine: res.engine,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || 'Sorry, I had trouble reaching the kitchen telemetry. Please try again.',
          dishes: [],
          actions: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open && (
        <div className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[400px] max-h-[78vh] rounded-3xl theme-card overflow-hidden flex flex-col shadow-2xl animate-chat-in border border-[#C56E52]/25">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#C56E52] to-[#A6533C] text-white px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif-display font-semibold text-base leading-tight">
                  DINEZY AI Assistant
                </h3>
                <p className="text-[11px] text-white/85 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {activeTableNumber
                    ? `Table #${activeTableNumber} Smart Guide`
                    : 'Live Menu & Wait-Time Aware'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center transition"
              aria-label="Close AI Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 max-h-[400px]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#C56E52] text-white rounded-br-sm'
                      : 'theme-surface rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Dish Chips */}
                {msg.dishes?.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {msg.dishes.map((d) => (
                      <Link
                        key={d._id}
                        to={`/menu/${d._id}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl theme-elevated hover:border-[#C56E52] transition text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{d.name}</p>
                          <p className="text-[11px] text-muted-theme">
                            {d.category} • {d.isVeg ? 'Veg' : 'Non-Veg'}
                          </p>
                        </div>
                        <span className="font-bold text-[#C56E52] shrink-0">₹{d.price}</span>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Quick navigation actions */}
                {msg.actions?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.actions.map((act) => (
                      <Link
                        key={act.to}
                        to={act.to}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#C56E52]/12 text-[#A6533C] dark:text-[#E8B49B] hover:bg-[#C56E52]/20 transition"
                      >
                        {act.label} <ArrowRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="theme-surface px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#C56E52] typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-[#C56E52] typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-[#C56E52] typing-dot" />
                </div>
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div className="px-4 py-2 border-t theme-border flex gap-1.5 overflow-x-auto no-scrollbar">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                className="shrink-0 text-[11px] px-3 py-1 rounded-full theme-surface hover:bg-[#C56E52] hover:text-white transition font-medium"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion();
            }}
            className="p-3 border-t theme-border flex items-center gap-2 bg-[var(--bg-elevated)]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about dishes, ₹ budget, wait time..."
              className="flex-1 bg-transparent text-sm px-2 py-1.5 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="btn-terracotta w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn-terracotta ml-auto flex items-center gap-2.5 px-4 py-3.5 rounded-full shadow-xl"
        aria-label="Open DINEZY AI Dining Assistant"
      >
        <Bot className="w-5 h-5" />
        <span className="text-sm font-semibold hidden sm:inline">
          {open ? 'Close Assistant' : 'AI Dining Assistant'}
        </span>
      </button>
    </div>
  );
}
