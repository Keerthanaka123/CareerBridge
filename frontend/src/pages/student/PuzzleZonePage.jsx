import React, { useEffect, useState } from 'react';
import { Puzzle, Lightbulb, CheckCircle2, Sparkles, Trophy } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = [
  'All',
  'Number Puzzles',
  'Logical Reasoning',
  'Pattern Recognition',
  'Coding Puzzles',
  'Brain Teasers',
];

const PuzzleZonePage = () => {
  const toast = useToast();
  const [puzzles, setPuzzles] = useState([]);
  const [puzzlePoints, setPuzzlePoints] = useState(0);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [showHint, setShowHint] = useState({});
  const [feedback, setFeedback] = useState({});

  const fetchPuzzles = () => {
    setLoading(true);
    api
      .get('/puzzles', { params: { category, difficulty } })
      .then((res) => {
        setPuzzles(res.data.puzzles || []);
        setPuzzlePoints(res.data.puzzlePoints || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPuzzles();
  }, [category, difficulty]);

  const handleSolve = async (puzzleId) => {
    const userAnswer = answers[puzzleId];
    if (!userAnswer || !userAnswer.trim()) {
      toast.error('Please enter your answer first.');
      return;
    }
    try {
      const res = await api.post(`/puzzles/${puzzleId}/submit`, { answer: userAnswer });
      setFeedback((prev) => ({ ...prev, [puzzleId]: res.data }));
      if (res.data.isCorrect) {
        toast.success(res.data.message);
        fetchPuzzles();
      } else {
        toast.info(res.data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error validating puzzle answer.');
    }
  };

  return (
    <DashboardLayout
      title="Puzzle Zone"
      subtitle="Sharpen analytical thinking with logic, coding, and pattern puzzles"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  category === c
                    ? 'bg-navy-900 text-gold-400 border-navy-900'
                    : 'bg-white text-navy-900 border-ivory-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-ivory-300 bg-white text-xs font-semibold"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <div className="px-4 py-1.5 rounded-xl navy-gradient text-gold-400 text-xs font-bold flex items-center gap-1.5">
              <Trophy className="w-4 h-4" /> {puzzlePoints} Points
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : puzzles.length === 0 ? (
          <Card className="text-center py-10 text-charcoal-500">
            No puzzles found for the selected filter.
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {puzzles.map((p) => {
              const fb = feedback[p._id];
              return (
                <Card key={p._id} className={p.isDailyPuzzle ? 'border-2 border-gold-400' : ''}>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      {p.isDailyPuzzle && (
                        <Badge tone="gold">
                          <Sparkles className="w-3 h-3" /> Daily Puzzle
                        </Badge>
                      )}
                      <Badge tone="navy">{p.category}</Badge>
                      <Badge tone="slate">{p.difficulty}</Badge>
                    </div>
                    {p.isSolved ? (
                      <Badge tone="green">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Solved
                      </Badge>
                    ) : (
                      <Badge tone="gold">+{p.points} pts</Badge>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-navy-900 flex items-center gap-2">
                    <Puzzle className="w-5 h-5 text-gold-500 shrink-0" />
                    {p.title}
                  </h3>
                  <p className="text-sm text-charcoal-700 mt-2 leading-relaxed">{p.prompt}</p>

                  {p.hints?.length > 0 && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setShowHint((prev) => ({ ...prev, [p._id]: !prev[p._id] }))}
                        className="text-xs font-semibold text-gold-600 inline-flex items-center gap-1 hover:underline"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        {showHint[p._id] ? 'Hide Hint' : 'Need a Hint?'}
                      </button>
                      {showHint[p._id] && (
                        <div className="mt-2 p-2.5 rounded-lg bg-gold-400/10 border border-gold-400/30 text-xs text-navy-900">
                          {p.hints.join(' • ')}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    <input
                      type="text"
                      value={answers[p._id] || ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [p._id]: e.target.value }))}
                      placeholder="Enter your answer..."
                      className="flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm focus:outline-none focus:border-navy-800"
                    />
                    <Button variant="primary" size="sm" onClick={() => handleSolve(p._id)}>
                      Check
                    </Button>
                  </div>

                  {fb && (
                    <div
                      className={`mt-3 p-3 rounded-xl text-xs ${
                        fb.isCorrect
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border border-amber-200 text-amber-900'
                      }`}
                    >
                      <p className="font-semibold">{fb.message}</p>
                      {fb.explanation && <p className="mt-1">{fb.explanation}</p>}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PuzzleZonePage;
