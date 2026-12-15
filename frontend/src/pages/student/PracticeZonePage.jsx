import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, RotateCcw, Play, History, Shuffle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Navbar from '../../components/layout/Navbar';
import { Card, Badge, Button, Select, LoadingSpinner, EmptyState } from '../../components/common/UI';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function Wrapper({ title, children }) {
  const { user } = useAuth();
  if (user) return <DashboardLayout title={title}>{children}</DashboardLayout>;
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

export default function PracticeZonePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [topics, setTopics] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Mixed');
  const [loading, setLoading] = useState(true);

  // Active quiz state
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [startedAt, setStartedAt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const loadTopics = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/practice/topics');
      setTopics(data.topics || []);
      setQuizzes(data.quizzes || []);
      if (user) {
        const histRes = await api.get('/practice/history');
        setHistory(histRes.data.attempts || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTopics();
  }, [user]);

  const categories = Array.from(
    new Map(topics.map((t) => [t.categoryId, { id: t.categoryId, name: t.categoryName }])).values()
  );
  const filteredTopics = selectedCategory
    ? topics.filter((t) => t.categoryId === selectedCategory)
    : topics;

  const startQuiz = async (opts = {}) => {
    if (!user) {
      showToast('Please log in to take practice quizzes and track your scores.', 'info');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post('/practice/start', {
        quizId: opts.quizId,
        categoryId: opts.categoryId || selectedCategory || undefined,
        topic: opts.topic || selectedTopic || undefined,
        difficulty,
        mode: opts.mode || 'topic',
        limit: 10,
      });
      setActiveQuiz({
        title: data.quizTitle,
        questions: data.questions,
        categoryId: opts.categoryId || selectedCategory,
        topic: opts.topic || selectedTopic || data.quizTitle,
        quizId: opts.quizId,
      });
      setAnswers({});
      setResult(null);
      setStartedAt(Date.now());
    } catch (err) {
      showToast(err?.response?.data?.message || 'No questions matched your selection.', 'error');
    }
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    try {
      const elapsedSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const payload = {
        quizId: activeQuiz.quizId,
        categoryId: activeQuiz.categoryId,
        topic: activeQuiz.topic,
        difficulty,
        timeTakenSeconds: elapsedSeconds,
        answers: activeQuiz.questions.map((q) => ({
          questionId: q._id,
          selectedOptionIndex: answers[q._id] ?? -1,
        })),
      };
      const { data } = await api.post('/practice/submit', payload);
      setResult(data);
      showToast(`Quiz submitted! Score: ${data.attempt.scorePercent}%`, 'success');
      loadTopics();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to submit quiz.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Wrapper title="Practice Zone">
      {loading ? (
        <LoadingSpinner />
      ) : activeQuiz && !result ? (
        <div className="max-w-3xl mx-auto space-y-5">
          <Card className="flex items-center justify-between">
            <div>
              <Badge tone="gold">{difficulty}</Badge>
              <h2 className="text-xl font-bold text-[#0B1D3A] mt-1">{activeQuiz.title}</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setActiveQuiz(null)}>
              Exit Quiz
            </Button>
          </Card>

          {activeQuiz.questions.map((q, idx) => (
            <Card key={q._id} className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Question {idx + 1} of {activeQuiz.questions.length}</span>
                <Badge tone="navy">{q.difficulty}</Badge>
              </div>
              <p className="font-semibold text-[#0B1D3A]">{q.questionText}</p>
              <div className="space-y-2">
                {q.options.map((opt, oIdx) => (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => setAnswers({ ...answers, [q._id]: oIdx })}
                    className={`w-full p-3 rounded-xl border text-left text-sm transition cursor-pointer ${
                      answers[q._id] === oIdx
                        ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                        : 'bg-white border-[#E2D9C8] hover:border-[#C59B27]'
                    }`}
                  >
                    <span className="font-semibold mr-2">{String.fromCharCode(65 + oIdx)}.</span>
                    {opt}
                  </button>
                ))}
              </div>
            </Card>
          ))}

          <div className="flex justify-end">
            <Button variant="gold" size="lg" loading={submitting} onClick={submitQuiz}>
              <CheckCircle2 className="w-4 h-4" /> Submit Quiz
            </Button>
          </div>
        </div>
      ) : result ? (
        <div className="max-w-3xl mx-auto space-y-6">
          <Card className="cb-navy-gradient text-white text-center space-y-3 py-8">
            <Badge tone="gold">Quiz Result</Badge>
            <h2 className="text-3xl font-bold">{result.attempt.scorePercent}% Score</h2>
            <p className="text-sm text-slate-200">
              You answered {result.attempt.correctCount} out of {result.attempt.totalQuestions}{' '}
              questions correctly in {result.attempt.timeTakenSeconds}s.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button variant="gold" size="sm" onClick={() => startQuiz({ topic: activeQuiz.topic })}>
                <RotateCcw className="w-4 h-4" /> Retry Quiz
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="!bg-white/10 !text-white !border-white/25"
                onClick={() => {
                  setActiveQuiz(null);
                  setResult(null);
                }}
              >
                Back to Topics
              </Button>
            </div>
          </Card>

          <div className="space-y-4">
            {result.reviewItems.map((item, idx) => (
              <Card key={item.questionId} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Question {idx + 1}</span>
                  <Badge tone={item.isCorrect ? 'green' : 'red'}>
                    {item.isCorrect ? 'Correct' : 'Incorrect'}
                  </Badge>
                </div>
                <p className="font-semibold text-[#0B1D3A]">{item.questionText}</p>
                <div className="space-y-1.5 text-sm">
                  {item.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className={`p-2.5 rounded-lg border ${
                        oIdx === item.correctOptionIndex
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium'
                          : oIdx === item.selectedOptionIndex && !item.isCorrect
                          ? 'bg-rose-50 border-rose-400 text-rose-900'
                          : 'bg-white border-slate-100 text-slate-600'
                      }`}
                    >
                      {opt}
                    </div>
                  ))}
                </div>
                <p className="text-xs bg-[#FAF7F2] p-3 rounded-xl text-slate-700">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#0B1D3A]">Configure Practice Quiz</h2>
                <p className="text-sm text-slate-500">
                  Select a category, topic, and difficulty—or launch a random mixed drill.
                </p>
              </div>
              <Button variant="gold" onClick={() => startQuiz({ mode: 'random' })}>
                <Shuffle className="w-4 h-4" /> Random Mixed Quiz
              </Button>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Select
                label="Category"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedTopic('');
                }}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Topic"
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
              >
                <option value="">All Topics</option>
                {filteredTopics.map((t, i) => (
                  <option key={i} value={t.topic}>
                    {t.topic} ({t.totalQuestions} Qs)
                  </option>
                ))}
              </Select>
              <Select
                label="Difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="Mixed">Mixed</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </div>

            <Button onClick={() => startQuiz({ mode: 'topic' })}>
              <Play className="w-4 h-4" /> Start Custom Quiz
            </Button>
          </Card>

          {/* Curated Quizzes */}
          {quizzes.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-[#0B1D3A] mb-3">Curated Topic Quizzes</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {quizzes.map((qz) => (
                  <Card key={qz._id} hover className="flex flex-col justify-between">
                    <div>
                      <Badge tone="navy">{qz.category?.name}</Badge>
                      <h4 className="font-bold text-[#0B1D3A] mt-2">{qz.title}</h4>
                      <p className="text-xs text-slate-500 mt-1">{qz.description}</p>
                    </div>
                    <Button
                      size="sm"
                      className="mt-4 w-full"
                      onClick={() => startQuiz({ quizId: qz._id })}
                    >
                      Start Quiz ({qz.timeLimitMinutes}m)
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Attempt History */}
          {user && (
            <Card className="space-y-4">
              <h3 className="text-lg font-bold text-[#0B1D3A] flex items-center gap-2">
                <History className="w-5 h-5 text-[#C59B27]" /> Recent Quiz Attempts
              </h3>
              {history.length === 0 ? (
                <EmptyState title="No quiz attempts yet" description="Complete a quiz above to view your attempt history." />
              ) : (
                <div className="space-y-2">
                  {history.map((h) => (
                    <div
                      key={h._id}
                      className="p-3 rounded-xl border border-[#E8DFD0] flex items-center justify-between text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1D3A]">{h.quiz?.title || h.topic}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(h.createdAt).toLocaleDateString('en-IN')} • {h.correctCount}/{h.totalQuestions} correct
                        </p>
                      </div>
                      <Badge tone={h.scorePercent >= 70 ? 'green' : 'amber'}>{h.scorePercent}%</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </Wrapper>
  );
}
