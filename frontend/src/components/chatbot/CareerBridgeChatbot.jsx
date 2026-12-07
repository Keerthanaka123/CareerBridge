import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X, Trash2, Bot, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const INITIAL_GREETING = {
  role: 'assistant',
  content:
    'Hello! I am CareerBridge Assistant. Ask me about Aptitude formulas, Programming & DSA concepts, Logical Reasoning, Resume & Interview prep, or how to navigate CareerBridge.',
};

const CareerBridgeChatbot = () => {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open && isAuthenticated) {
      api
        .get('/chatbot/history')
        .then((res) => {
          if (res.data.messages && res.data.messages.length > 0) {
            setMessages(res.data.messages);
          }
        })
        .catch(() => {});
    }
  }, [open, isAuthenticated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setError('');
    const nextMessages = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/chatbot/message', {
        message: trimmed,
        history: nextMessages.slice(-8),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.reply }]);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reach CareerBridge Assistant right now.');
    } finally {
      setLoading(false);
    }
  };

  const clearConversation = async () => {
    setError('');
    setMessages([INITIAL_GREETING]);
    if (isAuthenticated) {
      try {
        await api.delete('/chatbot/history');
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-full navy-gradient text-white shadow-2xl border border-gold-400/50 hover:scale-105 transition-transform"
          aria-label="Open CareerBridge Assistant"
        >
          <Sparkles className="w-5 h-5 text-gold-400" />
          <span className="text-sm font-semibold hidden sm:inline">CareerBridge Assistant</span>
          <MessageSquare className="w-4 h-4 sm:hidden text-gold-400" />
        </button>
      )}

      {open && (
        <div className="w-[92vw] sm:w-96 h-[520px] max-h-[82vh] bg-white rounded-2xl shadow-2xl border border-ivory-300 flex flex-col overflow-hidden">
          <div className="navy-gradient text-white px-4 py-3.5 flex items-center justify-between border-b border-gold-500/30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl gold-gradient text-navy-950 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-none">CareerBridge Assistant</h3>
                <p className="text-[11px] text-gold-300 mt-0.5">AI Study & Career Guide</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={clearConversation}
                title="Clear conversation"
                className="p-1.5 rounded-lg text-ivory-200 hover:bg-white/10 hover:text-white"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                title="Close chat"
                className="p-1.5 rounded-lg text-ivory-200 hover:bg-white/10 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ivory-50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-navy-900 text-white rounded-br-sm'
                      : 'bg-white border border-ivory-300 text-charcoal-800 rounded-bl-sm shadow-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-ivory-300 rounded-2xl px-3.5 py-2 text-xs text-charcoal-500">
                  Thinking...
                </div>
              </div>
            )}
            {error && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {error}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={sendMessage} className="p-3 bg-white border-t border-ivory-200 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about aptitude, DSA, interviews..."
              className="flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm focus:outline-none focus:border-navy-800"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3.5 py-2 rounded-xl bg-navy-900 text-white hover:bg-navy-800 disabled:opacity-50 transition-colors"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default CareerBridgeChatbot;
