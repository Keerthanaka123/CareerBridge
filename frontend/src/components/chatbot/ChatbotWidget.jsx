import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Trash2, Sparkles, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function ChatbotWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am CareerBridge Assistant. Ask me about aptitude tricks, programming & DSA doubts, interview preparation, resumes, or how to navigate CareerBridge!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (open && user) {
      api
        .get('/chat/history')
        .then(({ data }) => {
          if (data.messages && data.messages.length > 0) {
            setMessages(data.messages);
          }
        })
        .catch(() => {});
    }
  }, [open, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput('');
    setError('');
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    try {
      const { data } = await api.post('/chat/ask', { message: userText });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to reach CareerBridge Assistant right now.');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    if (user) {
      try {
        await api.delete('/chat/history');
      } catch {
        // ignore
      }
    }
    setMessages([
      {
        role: 'assistant',
        content: 'Conversation cleared! How can I help you prepare for your career today?',
      },
    ]);
  };

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-3 rounded-full cb-navy-gradient text-white shadow-xl border border-[#C59B27]/50 hover:scale-105 transition cursor-pointer"
        aria-label="Open CareerBridge Assistant"
      >
        {open ? <X className="w-5 h-5 text-[#DFB94A]" /> : <MessageCircle className="w-5 h-5 text-[#DFB94A]" />}
        <span className="text-sm font-semibold hidden sm:inline">CareerBridge Assistant</span>
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[92vw] max-w-md bg-white rounded-2xl border border-[#E8DFD0] shadow-2xl flex flex-col overflow-hidden h-[520px] max-h-[75vh]">
          <div className="cb-navy-gradient text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-[#C59B27]/20 text-[#DFB94A]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold font-sans">CareerBridge Assistant</h3>
                <p className="text-[11px] text-slate-300">AI Study & Career Tutor (Not a human mentor)</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={clearHistory}
                title="Clear conversation"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF7F2]/60">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0B1D3A] text-white rounded-br-sm'
                      : 'bg-white border border-[#E8DFD0] text-slate-800 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E8DFD0] rounded-2xl px-4 py-2.5 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C59B27]" />
                  Thinking...
                </div>
              </div>
            )}
            {error && <p className="text-xs text-rose-600 text-center">{error}</p>}
            <div ref={endRef} />
          </div>

          <form onSubmit={sendMessage} className="p-3 bg-white border-t border-[#E8DFD0] flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask aptitude, DSA, interview, or resume doubts..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#E2D9C8] text-sm focus:outline-none focus:border-[#C59B27]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-[#0B1D3A] text-[#DFB94A] hover:bg-[#132C54] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
