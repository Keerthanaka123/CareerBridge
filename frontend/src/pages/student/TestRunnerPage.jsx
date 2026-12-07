import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, Flag, ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const TestRunnerPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [attemptId, setAttemptId] = useState(null);
  const [test, setTest] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    api
      .post(`/tests/${id}/start`)
      .then((res) => {
        setAttemptId(res.data.attemptId);
        setTest(res.data.test);
        setSecondsLeft((res.data.test.durationMinutes || 15) * 60);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Unable to start test.');
        navigate('/student/tests');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  const submitTest = useCallback(
    async (isAuto = false) => {
      if (submittedRef.current || !attemptId || !test) return;
      submittedRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);

      const payload = test.questions.map((q) => ({
        questionId: q._id,
        selectedOptionIndex: answers[q._id] !== undefined ? answers[q._id] : -1,
        markedForReview: Boolean(marked[q._id]),
      }));

      try {
        const res = await api.post('/tests/submit', {
          attemptId,
          answers: payload,
          autoSubmitted: isAuto,
        });
        setResult(res.data.attempt);
        toast.success(
          isAuto ? 'Time expired! Test submitted automatically.' : 'Mock test submitted successfully!'
        );
      } catch (err) {
        submittedRef.current = false;
        toast.error(err.response?.data?.message || 'Submission failed.');
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, test, answers, marked, toast]
  );

  useEffect(() => {
    if (!test || result) return undefined;
    if (secondsLeft <= 0) {
      submitTest(true);
      return undefined;
    }
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, test, result, submitTest]);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading || !test) {
    return (
      <DashboardLayout title="Mock Assessment">
        <LoadingSpinner label="Preparing secure test session..." />
      </DashboardLayout>
    );
  }

  if (result) {
    return (
      <DashboardLayout title={`${test.title} — Scorecard`} subtitle="Server-verified assessment breakdown">
        <div className="space-y-6">
          <Card className="navy-gradient text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Badge tone="gold" className="bg-gold-400/20 text-gold-300 border-gold-400/40">
                  {result.status === 'auto_submitted' ? 'Auto-Submitted' : 'Completed'}
                </Badge>
                <h2 className="text-3xl font-bold mt-2">
                  Score: {result.totalScore} / {result.maxScore} ({result.accuracy}% Accuracy)
                </h2>
                <p className="text-sm text-ivory-200 mt-1">
                  Correct: {result.correctCount} · Incorrect: {result.incorrectCount} · Unanswered:{' '}
                  {result.unansweredCount} · Time Taken: {result.timeTakenSeconds}s
                </p>
              </div>
              <Button variant="gold" onClick={() => navigate('/student/tests')}>
                Back to Mock Tests
              </Button>
            </div>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-base font-bold text-navy-900 mb-3">Topic-wise Performance</h3>
              <div className="space-y-2.5">
                {(result.topicBreakdown || []).map((tb) => (
                  <div
                    key={tb.topic}
                    className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between text-sm"
                  >
                    <span className="font-semibold text-navy-900">{tb.topic}</span>
                    <Badge tone={tb.accuracy >= 60 ? 'green' : 'amber'}>
                      {tb.correct}/{tb.total} ({tb.accuracy}%)
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="text-base font-bold text-navy-900 mb-3">Improvement Suggestions</h3>
              <ul className="space-y-2.5 text-sm text-charcoal-700">
                {(result.improvementSuggestions || []).map((s, i) => (
                  <li key={i} className="p-3 rounded-xl bg-gold-400/10 border border-gold-400/30">
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const questions = test.questions || [];
  const currentQ = questions[currentIdx];

  return (
    <DashboardLayout title={test.title} subtitle={`${test.type} Assessment`}>
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <Card className="flex items-center justify-between py-3.5 px-5 bg-navy-950 text-white border-none">
            <span className="text-sm font-semibold">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-mono font-bold ${
                secondsLeft < 60 ? 'bg-rose-600 text-white' : 'bg-gold-500 text-navy-950'
              }`}
            >
              <Clock className="w-4 h-4" /> {formatTimer(secondsLeft)}
            </span>
          </Card>

          {currentQ && (
            <Card className="space-y-5">
              <div className="flex items-center justify-between">
                <Badge tone="navy">{currentQ.topic}</Badge>
                <button
                  type="button"
                  onClick={() =>
                    setMarked((prev) => ({ ...prev, [currentQ._id]: !prev[currentQ._id] }))
                  }
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border ${
                    marked[currentQ._id]
                      ? 'bg-amber-100 border-amber-400 text-amber-900'
                      : 'bg-ivory-50 border-ivory-300 text-charcoal-700'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {marked[currentQ._id] ? 'Marked for Review' : 'Mark for Review'}
                </button>
              </div>

              <p className="text-base font-semibold text-navy-900 leading-relaxed">
                {currentQ.questionText}
              </p>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [currentQ._id]: idx }))
                    }
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${
                      answers[currentQ._id] === idx
                        ? 'bg-navy-900 text-white border-navy-900 font-semibold'
                        : 'bg-ivory-50 text-charcoal-800 border-ivory-300 hover:border-gold-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-ivory-200">
                <Button
                  variant="outline"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => i - 1)}
                >
                  <ArrowLeft className="w-4 h-4" /> Previous
                </Button>
                <div className="flex gap-2">
                  {currentIdx < questions.length - 1 ? (
                    <Button variant="primary" onClick={() => setCurrentIdx((i) => i + 1)}>
                      Next <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button variant="gold" onClick={() => setConfirmOpen(true)}>
                      <CheckCircle2 className="w-4 h-4" /> Finish & Submit
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Question Palette */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <h3 className="text-sm font-bold text-navy-900 mb-3">Question Navigator</h3>
            <div className="grid grid-cols-5 gap-2 mb-4">
              {questions.map((q, idx) => {
                const isAnswered = answers[q._id] !== undefined;
                const isMarked = Boolean(marked[q._id]);
                return (
                  <button
                    key={q._id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold border transition-all ${
                      currentIdx === idx
                        ? 'ring-2 ring-gold-500 border-navy-900'
                        : 'border-ivory-300'
                    } ${
                      isMarked
                        ? 'bg-amber-200 text-amber-950'
                        : isAnswered
                        ? 'bg-emerald-600 text-white'
                        : 'bg-ivory-100 text-navy-900'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-charcoal-600 space-y-1 mb-4">
              <p>• Green: Answered ({Object.keys(answers).length})</p>
              <p>• Amber: Marked for Review ({Object.values(marked).filter(Boolean).length})</p>
              <p>• Ivory: Not Visited / Unanswered</p>
            </div>

            <Button
              variant="gold"
              className="w-full"
              onClick={() => setConfirmOpen(true)}
            >
              Submit Assessment
            </Button>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirm Final Submission"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 text-sm text-charcoal-700">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p>
              You have answered <strong>{Object.keys(answers).length}</strong> out of{' '}
              <strong>{questions.length}</strong> questions. Once submitted, you cannot modify your answers.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Resume Test
            </Button>
            <Button variant="gold" loading={submitting} onClick={() => submitTest(false)}>
              Yes, Submit Now
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default TestRunnerPage;
