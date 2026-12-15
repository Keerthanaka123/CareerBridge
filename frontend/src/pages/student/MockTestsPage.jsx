import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Lock,
  Play,
  Award,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Navbar from '../../components/layout/Navbar';
import {
  Card,
  Badge,
  Button,
  Modal,
  ProgressBar,
  LoadingSpinner,
  EmptyState,
} from '../../components/common/UI';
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

export default function MockTestsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tests, setTests] = useState([]);
  const [selectedType, setSelectedType] = useState('');
  const [loading, setLoading] = useState(true);

  // Active exam runner state
  const [session, setSession] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const timerRef = useRef(null);

  const loadTests = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tests', {
        params: selectedType ? { type: selectedType } : {},
      });
      setTests(data.tests || []);
    } finally {
      setLoading(false);
    }
  }, [selectedType]);

  useEffect(() => {
    loadTests();
  }, [loadTests]);

  const handleSubmitTest = useCallback(
    async (isAutoSubmit = false) => {
      if (!session || submitting) return;
      clearInterval(timerRef.current);
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        const payload = {
          isAutoSubmit,
          answers: session.test.questions.map((q) => ({
            questionId: q._id,
            selectedOptionIndex: answers[q._id] ?? -1,
            markedForReview: Boolean(flagged[q._id]),
          })),
        };
        const { data } = await api.post(`/tests/attempts/${session.attemptId}/submit`, payload);
        setResult(data.attempt);
        setSession(null);
        showToast(
          isAutoSubmit ? 'Time expired — test auto-submitted.' : 'Mock test submitted!',
          'success'
        );
        loadTests();
      } catch (err) {
        showToast(err?.response?.data?.message || 'Submission failed.', 'error');
      } finally {
        setSubmitting(false);
      }
    },
    [session, submitting, answers, flagged, showToast, loadTests]
  );

  // Countdown timer effect with auto-submit
  useEffect(() => {
    if (!session) return undefined;
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmitTest(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [session, handleSubmitTest]);

  const startTest = async (test) => {
    if (!user) {
      showToast('Please log in to start a timed Mock Test.', 'info');
      navigate('/login');
      return;
    }
    if (!test.hasAccess) {
      navigate(`/student/payments?type=premium_test&ref=${test._id}`);
      return;
    }
    try {
      const { data } = await api.post(`/tests/${test._id}/start`);
      setSession(data);
      setAnswers({});
      setFlagged({});
      setCurrentIdx(0);
      setResult(null);
      setSecondsLeft(data.test.durationMinutes * 60);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not start mock test.', 'error');
    }
  };

  const viewPastResult = async (attemptId) => {
    try {
      const { data } = await api.get(`/tests/attempts/${attemptId}`);
      setResult(data.attempt);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not load result.', 'error');
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <Wrapper title="Mock Tests">
        <LoadingSpinner />
      </Wrapper>
    );
  }

  // ACTIVE EXAM RUNNER VIEW
  if (session) {
    const questions = session.test.questions;
    const currentQ = questions[currentIdx];
    return (
      <Wrapper title={session.test.title}>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">
                  Question {currentIdx + 1} of {questions.length} • {currentQ.topic}
                </p>
                <h2 className="font-bold text-[#0B1D3A]">{session.test.title}</h2>
              </div>
              <div
                className={`px-4 py-2 rounded-xl font-mono font-bold text-base flex items-center gap-2 ${
                  secondsLeft <= 60 ? 'bg-rose-100 text-rose-700' : 'bg-[#0B1D3A] text-[#DFB94A]'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatTimer(secondsLeft)}
              </div>
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge tone="navy">{currentQ.difficulty}</Badge>
                <button
                  type="button"
                  onClick={() => setFlagged({ ...flagged, [currentQ._id]: !flagged[currentQ._id] })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    flagged[currentQ._id]
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {flagged[currentQ._id] ? 'Marked for Review' : 'Mark for Review'}
                </button>
              </div>

              <p className="text-base font-semibold text-[#0B1D3A] leading-relaxed">
                {currentQ.questionText}
              </p>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, oIdx) => (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => setAnswers({ ...answers, [currentQ._id]: oIdx })}
                    className={`w-full p-3.5 rounded-xl border text-left text-sm transition cursor-pointer ${
                      answers[currentQ._id] === oIdx
                        ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                        : 'bg-white border-[#E2D9C8] hover:border-[#C59B27]'
                    }`}
                  >
                    <span className="font-bold mr-2">{String.fromCharCode(65 + oIdx)}.</span>
                    {opt}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#E8DFD0]">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </Button>
                {currentIdx < questions.length - 1 ? (
                  <Button size="sm" onClick={() => setCurrentIdx((i) => i + 1)}>
                    Next <ChevronRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button variant="gold" size="sm" onClick={() => setConfirmOpen(true)}>
                    Finish & Submit
                  </Button>
                )}
              </div>
            </Card>
          </div>

          {/* Question Navigator */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="space-y-4">
              <h3 className="font-bold text-[#0B1D3A]">Question Navigator</h3>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = answers[q._id] !== undefined && answers[q._id] !== -1;
                  const isFlagged = flagged[q._id];
                  return (
                    <button
                      key={q._id}
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-10 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        idx === currentIdx ? 'ring-2 ring-[#C59B27]' : ''
                      } ${
                        isFlagged
                          ? 'bg-amber-100 border-amber-400 text-amber-900'
                          : isAnswered
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-[#E2D9C8] text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-[#E8DFD0]">
                <p>Answered: {Object.keys(answers).length} / {questions.length}</p>
                <p>Marked for Review: {Object.values(flagged).filter(Boolean).length}</p>
              </div>
              <Button variant="gold" className="w-full" onClick={() => setConfirmOpen(true)}>
                Submit Mock Test
              </Button>
            </Card>
          </div>
        </div>

        <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirm Test Submission">
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              You have answered <strong>{Object.keys(answers).length}</strong> out of{' '}
              <strong>{questions.length}</strong> questions. Once submitted, answers cannot be edited.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                Review Answers
              </Button>
              <Button variant="gold" loading={submitting} onClick={() => handleSubmitTest(false)}>
                Confirm Submit
              </Button>
            </div>
          </div>
        </Modal>
      </Wrapper>
    );
  }

  // RESULT REPORT VIEW
  if (result) {
    return (
      <Wrapper title="Mock Test Result">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="cb-navy-gradient text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <Badge tone="gold">{result.test?.type || 'Assessment Report'}</Badge>
                <h2 className="text-2xl font-bold mt-2">{result.test?.title}</h2>
                <p className="text-xs text-slate-300 mt-1">
                  Time Taken: {Math.floor(result.timeTakenSeconds / 60)}m {result.timeTakenSeconds % 60}s
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-3xl font-bold text-[#DFB94A]">
                  {result.totalScore} / {result.maxScore}
                </p>
                <p className="text-sm text-slate-200">{result.accuracyPercent}% Accuracy</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10 text-center text-sm">
              <div className="p-3 rounded-xl bg-white/10">
                <p className="text-emerald-300 font-bold text-lg">{result.correctCount}</p>
                <p className="text-xs text-slate-300">Correct</p>
              </div>
              <div className="p-3 rounded-xl bg-white/10">
                <p className="text-rose-300 font-bold text-lg">{result.incorrectCount}</p>
                <p className="text-xs text-slate-300">Incorrect</p>
              </div>
              <div className="p-3 rounded-xl bg-white/10">
                <p className="text-amber-300 font-bold text-lg">{result.unansweredCount}</p>
                <p className="text-xs text-slate-300">Unanswered</p>
              </div>
            </div>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="space-y-3">
              <h3 className="font-bold text-[#0B1D3A]">Topic-Wise Performance</h3>
              {(result.topicBreakdown || []).map((tb, idx) => (
                <ProgressBar
                  key={idx}
                  value={tb.accuracyPercent}
                  label={`${tb.topic} (${tb.correct}/${tb.total})`}
                />
              ))}
            </Card>
            <Card className="space-y-3">
              <h3 className="font-bold text-[#0B1D3A] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#C59B27]" /> Improvement Suggestions
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {(result.improvementSuggestions || []).map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
              <Button variant="outline" size="sm" onClick={() => setResult(null)}>
                Back to All Mock Tests
              </Button>
            </Card>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-[#0B1D3A]">Question Solutions</h3>
            {(result.answers || []).map((ans, idx) => (
              <Card key={idx} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">
                    Q{idx + 1} • {ans.question?.topic}
                  </span>
                  <Badge tone={ans.isCorrect ? 'green' : 'red'}>
                    {ans.isCorrect ? 'Correct' : ans.selectedOptionIndex === -1 ? 'Skipped' : 'Incorrect'}
                  </Badge>
                </div>
                <p className="font-semibold text-sm text-[#0B1D3A]">{ans.question?.questionText}</p>
                <p className="text-xs text-emerald-800">
                  <strong>Correct Answer:</strong>{' '}
                  {ans.question?.options?.[ans.question?.correctOptionIndex]}
                </p>
                <p className="text-xs text-slate-600 bg-[#FAF7F2] p-2.5 rounded-lg">
                  {ans.question?.explanation}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </Wrapper>
    );
  }

  // MOCK TEST CATALOG VIEW
  return (
    <Wrapper title="Mock Tests & Assessments">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {[
            '',
            'Aptitude Test',
            'Technical Test',
            'Programming Assessment',
            'Logical Reasoning Test',
            'Full-Length Placement Test',
          ].map((type) => (
            <button
              key={type || 'all'}
              onClick={() => setSelectedType(type)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                selectedType === type
                  ? 'bg-[#0B1D3A] text-white'
                  : 'bg-white border border-[#E8DFD0] text-slate-700'
              }`}
            >
              {type || 'All Tests'}
            </button>
          ))}
        </div>

        {tests.length === 0 ? (
          <EmptyState title="No mock tests available" />
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tests.map((t) => (
              <Card key={t._id} hover className="flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge tone="navy">{t.type}</Badge>
                    <Badge tone={t.isPremium ? 'gold' : 'green'}>
                      {t.isPremium ? (t.hasAccess ? 'Unlocked' : `Premium ₹${t.price}`) : 'Free'}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1D3A]">{t.title}</h3>
                  <p className="text-sm text-slate-600 mt-2">{t.description}</p>
                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                    <span>{t.questionCount} questions</span>
                    <span>{t.durationMinutes} mins</span>
                    <span>{t.totalMarks} marks</span>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#F4EFE6]">
                  <Button
                    variant={t.hasAccess ? 'primary' : 'gold'}
                    className="w-full"
                    onClick={() => startTest(t)}
                  >
                    {t.hasAccess ? (
                      <>
                        <Play className="w-4 h-4" /> Start Mock Test
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" /> Unlock Test (₹{t.price})
                      </>
                    )}
                  </Button>
                  {t.userAttempts?.length > 0 && (
                    <button
                      onClick={() => viewPastResult(t.userAttempts[0]._id)}
                      className="w-full text-xs font-semibold text-[#946F0E] hover:underline py-1 cursor-pointer"
                    >
                      View Latest Result ({t.userAttempts[0].accuracyPercent}%) →
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Wrapper>
  );
}
