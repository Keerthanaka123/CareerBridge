import { useState, useEffect, useCallback } from 'react';
import { Lightbulb, CheckCircle2, Sparkles, Send } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Card, Badge, Button, LoadingSpinner, EmptyState } from '../../components/common/UI';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const PUZZLE_CATEGORIES = [
  'All',
  'Number puzzles',
  'Logical reasoning',
  'Pattern recognition',
  'Coding puzzles',
  'Brain teasers',
];

export default function PuzzleZonePage() {
  const { showToast } = useToast();
  const [puzzles, setPuzzles] = useState([]);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [revealedHints, setRevealedHints] = useState({});
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState({});

  const loadPuzzles = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/puzzles', {
        params: {
          ...(category !== 'All' ? { category } : {}),
          ...(difficulty ? { difficulty } : {}),
        },
      });
      setPuzzles(data.puzzles || []);
    } finally {
      setLoading(false);
    }
  }, [category, difficulty]);

  useEffect(() => {
    loadPuzzles();
  }, [loadPuzzles]);

  const submitAnswer = async (puzzleId) => {
    const ans = answers[puzzleId];
    if (!ans || !ans.trim()) return;
    try {
      const usedHint = (revealedHints[puzzleId] || 0) > 0;
      const { data } = await api.post(`/puzzles/${puzzleId}/solve`, { answer: ans, usedHint });
      setFeedback((prev) => ({ ...prev, [puzzleId]: data }));
      if (data.isCorrect) {
        showToast(data.message, 'success');
        loadPuzzles();
      } else {
        showToast(data.message, 'error');
      }
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error checking puzzle answer.', 'error');
    }
  };

  return (
    <DashboardLayout title="Puzzle Zone">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {PUZZLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? 'bg-[#0B1D3A] text-white'
                  : 'bg-white border border-[#E8DFD0] text-slate-700 hover:border-[#C59B27]'
              }`}
            >
              {cat}
            </button>
          ))}
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="ml-auto px-3 py-2 rounded-xl border border-[#E8DFD0] bg-white text-xs font-semibold text-[#0B1D3A]"
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : puzzles.length === 0 ? (
          <EmptyState title="No puzzles found" description="Try another category or difficulty." />
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {puzzles.map((p) => {
              const hintCount = revealedHints[p._id] || 0;
              const fb = feedback[p._id];
              return (
                <Card
                  key={p._id}
                  className={`flex flex-col justify-between space-y-4 ${
                    p.isDailyPuzzle ? 'ring-2 ring-[#C59B27]' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {p.isDailyPuzzle && (
                          <Badge tone="gold">
                            <Sparkles className="w-3 h-3 mr-1" /> Daily Puzzle
                          </Badge>
                        )}
                        <Badge tone="navy">{p.category}</Badge>
                        <Badge tone="slate">{p.difficulty}</Badge>
                      </div>
                      <span className="text-xs font-bold text-[#946F0E]">+{p.points} pts</span>
                    </div>

                    <h3 className="text-lg font-bold text-[#0B1D3A] flex items-center gap-2">
                      {p.title}
                      {p.isSolved && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    </h3>

                    <p className="text-sm text-slate-700 leading-relaxed">{p.prompt}</p>

                    {p.hints?.length > 0 && hintCount > 0 && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                        {p.hints.slice(0, hintCount).map((h, i) => (
                          <p key={i}>
                            <strong>Hint {i + 1}:</strong> {h}
                          </p>
                        ))}
                      </div>
                    )}

                    {fb?.isCorrect && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                        <p className="font-bold">{fb.message}</p>
                        <p className="mt-1">{fb.explanation}</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#F4EFE6] space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={answers[p._id] || ''}
                        onChange={(e) => setAnswers({ ...answers, [p._id]: e.target.value })}
                        placeholder="Enter your answer..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-[#E2D9C8] text-sm focus:outline-none focus:border-[#C59B27]"
                      />
                      <Button size="sm" onClick={() => submitAnswer(p._id)}>
                        <Send className="w-3.5 h-3.5" /> Check
                      </Button>
                    </div>
                    {p.hints?.length > hintCount && (
                      <button
                        type="button"
                        onClick={() => setRevealedHints({ ...revealedHints, [p._id]: hintCount + 1 })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#946F0E] hover:underline cursor-pointer"
                      >
                        <Lightbulb className="w-3.5 h-3.5" /> Reveal Hint ({hintCount}/{p.hints.length})
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
