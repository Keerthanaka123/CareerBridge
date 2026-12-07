import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Clock, Lock, Award, Play } from 'lucide-react';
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

const TEST_TYPES = [
  'All',
  'Aptitude',
  'Technical',
  'Programming',
  'Logical Reasoning',
  'Full-Length Placement',
];

const MockTestsPage = ({ publicMode = false }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [tests, setTests] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [selectedType, setSelectedType] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadTests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tests', { params: { type: selectedType } });
      setTests(res.data.tests || []);
      if (isAuthenticated && user?.role === 'student') {
        const attRes = await api.get('/tests/attempts');
        setAttempts(attRes.data.attempts || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTests();
  }, [selectedType, isAuthenticated, user?.role]);

  const handleStartOrUnlock = async (test) => {
    if (!isAuthenticated) {
      toast.info('Please log in as a Student to take mock tests.');
      navigate('/login');
      return;
    }
    if (test.hasAccess) {
      navigate(`/student/tests/${test._id}/run`);
      return;
    }

    try {
      const orderRes = await api.post('/payments/create-order', {
        purpose: 'premium_test',
        referenceId: test._id,
        idempotencyKey: `test-${test._id}-${user?.id}-${Date.now()}`,
      });
      const { keyId, order, payment } = orderRes.data;
      if (!window.Razorpay) {
        toast.error('Razorpay Checkout failed to load.');
        return;
      }
      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'CareerBridge',
        description: `Unlock Mock Test: ${test.title}`,
        order_id: order.id,
        prefill: { name: user?.fullName, email: user?.email, contact: user?.phone },
        theme: { color: '#0B1D3A' },
        handler: async (response) => {
          await api.post('/payments/verify', response);
          toast.success('Mock test unlocked!');
          loadTests();
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/cancel', { paymentId: payment._id, status: 'cancelled' });
          },
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to initiate payment.');
    }
  };

  const body = (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TEST_TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setSelectedType(t)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              selectedType === t
                ? 'bg-navy-900 text-gold-400 border-navy-900'
                : 'bg-white text-navy-900 border-ivory-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading placement mock tests..." />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <Card key={test._id} hover className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge tone="navy">{test.type}</Badge>
                  {test.isPremium && !test.hasAccess ? (
                    <Badge tone="gold">
                      <Lock className="w-3 h-3" /> ₹{test.price}
                    </Badge>
                  ) : (
                    <Badge tone="green">{test.isPremium ? 'Unlocked' : 'Free'}</Badge>
                  )}
                </div>
                <h3 className="text-lg font-bold text-navy-900">{test.title}</h3>
                <p className="text-sm text-charcoal-500 mt-1.5 mb-4">{test.description}</p>
              </div>

              <div className="pt-3 border-t border-ivory-200 space-y-3">
                <div className="flex items-center justify-between text-xs text-charcoal-600">
                  <span className="inline-flex items-center gap-1">
                    <ClipboardCheck className="w-3.5 h-3.5 text-navy-800" /> {test.questionCount} Questions
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-gold-600" /> {test.durationMinutes} mins
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-emerald-600" /> {test.totalMarks} Marks
                  </span>
                </div>
                <Button
                  variant={test.hasAccess ? 'primary' : 'gold'}
                  size="sm"
                  className="w-full"
                  onClick={() => handleStartOrUnlock(test)}
                >
                  {test.hasAccess ? (
                    <>
                      <Play className="w-4 h-4" /> Start Mock Test
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" /> Unlock for ₹{test.price}
                    </>
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {isAuthenticated && attempts.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold text-navy-900 mb-4">Your Past Mock Test Attempts</h2>
          <div className="space-y-3">
            {attempts.map((a) => (
              <div
                key={a._id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-ivory-50 border border-ivory-200 text-sm"
              >
                <div>
                  <p className="font-bold text-navy-900">{a.test?.title || 'Mock Test'}</p>
                  <p className="text-xs text-charcoal-500">
                    {new Date(a.createdAt).toLocaleString('en-IN')} · Time taken: {a.timeTakenSeconds}s
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={a.accuracy >= 60 ? 'green' : 'amber'}>
                    Score: {a.totalScore}/{a.maxScore} ({a.accuracy}%)
                  </Badge>
                </div>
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
            <h1 className="font-serif text-3xl font-bold text-navy-900">Placement Mock Tests & Assessments</h1>
            <p className="text-charcoal-600 mt-1">
              Timed placement simulations with server-side evaluation and topic-wise diagnostics.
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
      title="Mock Tests & Assessments"
      subtitle="Placement-style timed exams with automated topic-wise diagnostics"
    >
      {body}
    </DashboardLayout>
  );
};

export default MockTestsPage;
