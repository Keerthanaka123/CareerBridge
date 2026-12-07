import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, CheckCircle2, XCircle, RotateCcw, Shuffle, Play } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const PracticeZonePage = ({ publicMode = false }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [topics, setTopics] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [loading, setLoading] = useState(true);

  const [activeSession, setActiveSession] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [startTime, setStartTime] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, quizRes, topicRes] = await Promise.all([
        api.get('/academy/categories'),
        api.get('/practice/quizzes'),
        api.get('/practice/topics'),
      ]);
      setCategories(catRes.data.categories || []);
      setQuizzes(quizRes.data.quizzes || []);
      setTopics(topicRes.data.topics || []);

      if (isAuthenticated && user?.role === 'student') {
        const attRes = await api.get('/practice/attempts');
        setAttempts(attRes.data.attempts || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAuthenticated, user?.role]);

  const startSession = async (params) => {
    if (!isAuthenticated) {
      toast.info('Please log in to start a practice quiz and track your score.');
      navigate('/login');
      return;
    }
    try {
      const res = await api.get('/practice/session/start', { params });
      if (!res.data.session.questions.length) {
        toast.info('No questions matched those filters. Try selecting "All".');
        return;
      }
      setActiveSession(res.data.session);
      setSelectedAnswers({});
      setResult(null);
      setStartTime(Date.now());
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start quiz session.');
    }
  };

  const handleSubmitQuiz = async () => {
    const answersPayload = activeSession.questions.map((q) => ({
      questionId: q._id,
      selectedOptionIndex:
        selectedAnswers[q._id] !== undefined ? selectedAnswers[q._id] : -1,
    }));
    const timeTakenSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    try {
      const res = await api.post('/practice/session/submit', {
        quizId: activeSession.quizId,
        mode: activeSession.mode,
        topic: activeSession.topic,
        answers: answersPayload,
        timeTakenSeconds,
      });
      setResult(res.data);
      toast.success(`Quiz submitted! You scored ${res.data.attempt.scorePercentage}%.`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit quiz.');
    }
  };

  const body = loading ? (
    <LoadingSpinner label="Loading Practice Zone..." />
  ) : activeSession ? (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="gold">{activeSession.topic}</Badge>
          <h2 className="text-xl font-bold text-navy-900 mt-1">{activeSession.title}</h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setActiveSession(null);
            setResult(null);
          }}
        >
          Exit Practice
        </Button>
      </div>

      {result ? (
        <div className="space-y-5">
          <Card className="navy-gradient text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-gold-300 font-semibold">
                Practice Result
              </p>
              <h3 className="text-3xl font-bold mt-1">
                {result.attempt.correctCount} / {result.attempt.totalQuestions} Correct (
                {result.attempt.scorePercentage}%)
              </h3>
              <p className="text-sm text-ivory-200 mt-1">
                Time taken: {result.attempt.timeTakenSeconds} seconds
              </p>
            </div>
            <Button
              variant="gold"
              onClick={() => startSession({ quizId: activeSession.quizId, mode: activeSession.mode, topic: activeSession.topic })}
            >
              <RotateCcw className="w-4 h-4" /> Retry Quiz
            </Button>
          </Card>

          <div className="space-y-4">
            {result.review.map((item, idx) => (
              <Card key={item.questionId}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-navy-900">
                    Q{idx + 1}. {item.questionText}
                  </p>
                  {item.isCorrect ? (
                    <Badge tone="green">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                    </Badge>
                  ) : (
                    <Badge tone="red">
                      <XCircle className="w-3.5 h-3.5" /> Incorrect
                    </Badge>
                  )}
                </div>
                <div className="mt-3 space-y-1.5 text-sm">
                  {item.options.map((opt, optIdx) => (
                    <div
                      key={optIdx}
                      className={`px-3 py-2 rounded-lg border ${
                        optIdx === item.correctOptionIndex
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                          : optIdx === item.selectedOptionIndex
                          ? 'bg-rose-50 border-rose-300 text-rose-900'
                          : 'bg-ivory-50 border-ivory-200 text-charcoal-700'
                      }`}
                    >
                      {opt}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-charcoal-600 bg-ivory-100 p-3 rounded-lg">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {activeSession.questions.map((q, idx) => (
            <Card key={q._id}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase text-gold-600">
                  Question {idx + 1} · {q.difficulty}
                </span>
                <Badge tone="slate">{q.topic}</Badge>
              </div>
              <p className="font-semibold text-navy-900 mb-3">{q.questionText}</p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {q.options.map((opt, optIdx) => (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() =>
                      setSelectedAnswers((prev) => ({ ...prev, [q._id]: optIdx }))
                    }
                    className={`text-left px-4 py-2.5 rounded-xl border text-sm transition-all ${
                      selectedAnswers[q._id] === optIdx
                        ? 'bg-navy-900 text-white border-navy-900 font-semibold'
                        : 'bg-ivory-50 text-charcoal-800 border-ivory-300 hover:border-gold-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </Card>
          ))}

          <div className="flex justify-end">
            <Button variant="gold" size="lg" onClick={handleSubmitQuiz}>
              Submit Practice Quiz
            </Button>
          </div>
        </div>
      )}
    </div>
  ) : (
    <div className="space-y-6">
      {/* Custom Topic / Random Practice Launcher */}
      <Card>
        <h2 className="text-lg font-bold text-navy-900 mb-4">Custom Topic or Random MCQ Practice</h2>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Category</label>
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Topic</label>
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
            >
              <option value="All">All Topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal-600 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
            >
              <option value="All">All Levels</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            onClick={() =>
              startSession({
                categoryId: selectedCat,
                topic: selectedTopic,
                difficulty,
                mode: 'topic_practice',
              })
            }
          >
            <Play className="w-4 h-4" /> Start Topic Practice
          </Button>
          <Button
            variant="gold"
            onClick={() =>
              startSession({
                difficulty,
                mode: 'random_practice',
                limit: 10,
              })
            }
          >
            <Shuffle className="w-4 h-4" /> Random 10-Question Challenge
          </Button>
        </div>
      </Card>

      {/* Curated Quizzes */}
      <div>
        <h2 className="text-lg font-bold text-navy-900 mb-4">Curated Topic Quizzes</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((q) => (
            <Card key={q._id} hover className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge tone="navy">{q.category?.name}</Badge>
                  <Badge tone="gold">{q.difficulty}</Badge>
                </div>
                <h3 className="font-bold text-navy-900">{q.title}</h3>
                <p className="text-sm text-charcoal-500 mt-1 mb-4">{q.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-ivory-200">
                <span className="text-xs text-charcoal-500">
                  {q.questionCount} Qs · {q.timeLimitMinutes} mins
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => startSession({ quizId: q._id })}
                >
                  Start Quiz
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Attempt History */}
      {isAuthenticated && attempts.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-navy-900 mb-4">Recent Quiz Attempts</h2>
          <div className="space-y-2.5">
            {attempts.slice(0, 6).map((a) => (
              <div
                key={a._id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-ivory-50 border border-ivory-200 text-sm"
              >
                <div>
                  <p className="font-semibold text-navy-900">{a.quiz?.title || a.topic}</p>
                  <p className="text-xs text-charcoal-500">
                    {new Date(a.createdAt).toLocaleString('en-IN')} · {a.timeTakenSeconds}s
                  </p>
                </div>
                <Badge tone={a.scorePercentage >= 70 ? 'green' : 'amber'}>
                  {a.correctCount}/{a.totalQuestions} ({a.scorePercentage}%)
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );

  if (publicMode || !isAuthenticated || user?.role !== 'student') {
    return (
      <div className="min-h-screen flex flex-col bg-ivory-100">
        <PublicNavbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <h1 className="font-serif text-3xl font-bold text-navy-900">Practice Zone: MCQs & Quizzes</h1>
            <p className="text-charcoal-600 mt-1">
              Test your skills with topic-wise MCQs, instant feedback, and detailed explanations.
            </p>
          </div>
          {body}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <DashboardLayout
      title="Practice Zone"
      subtitle="Topic-wise MCQs, random challenges, and detailed answer explanations"
    >
      {body}
    </DashboardLayout>
  );
};

export default PracticeZonePage;
