import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Lock,
  BookOpen,
  Lightbulb,
  FileText,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ProgressBar from '../../components/common/ProgressBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AlertMessage from '../../components/common/AlertMessage';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';

const ModuleReaderPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [moduleData, setModuleData] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [resources, setResources] = useState([]);
  const [progress, setProgress] = useState(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [unlocking, setUnlocking] = useState(false);

  const loadModule = useCallback(() => {
    setLoading(true);
    api
      .get(`/academy/modules/${id}`)
      .then((res) => {
        setModuleData(res.data.module);
        setLessons(res.data.lessons || []);
        setResources(res.data.resources || []);
        setProgress(res.data.progress);
        setHasAccess(res.data.hasAccess);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Unable to load module.');
      })
      .finally(() => setLoading(false));
  }, [id, toast]);

  useEffect(() => {
    loadModule();
  }, [loadModule]);

  const handleMarkComplete = async (lessonId) => {
    try {
      const res = await api.post(`/academy/modules/${id}/lessons/${lessonId}/complete`);
      setProgress(res.data.progress);
      toast.success('Lesson marked as completed!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update progress.');
    }
  };

  const handleDownloadPdf = async (resource) => {
    try {
      const res = await api.get(`/academy/resources/${resource._id}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', resource.originalName || 'notes.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${resource.originalName}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download PDF.');
    }
  };

  const handleUnlockPremium = async () => {
    setUnlocking(true);
    try {
      const orderRes = await api.post('/payments/create-order', {
        purpose: 'premium_module',
        referenceId: moduleData._id,
        idempotencyKey: `mod-${moduleData._id}-${user?.id}-${Date.now()}`,
      });
      const { keyId, order, payment } = orderRes.data;
      if (!window.Razorpay) {
        toast.error('Razorpay Checkout failed to load.');
        setUnlocking(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'CareerBridge',
        description: `Unlock ${moduleData.title}`,
        order_id: order.id,
        prefill: { name: user?.fullName, email: user?.email, contact: user?.phone },
        theme: { color: '#0B1D3A' },
        handler: async (response) => {
          await api.post('/payments/verify', response);
          toast.success('Module unlocked successfully!');
          loadModule();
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
    } finally {
      setUnlocking(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Learning Module">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  if (!moduleData) {
    return (
      <DashboardLayout title="Module Not Found">
        <AlertMessage type="error" message="Requested learning module could not be loaded." />
      </DashboardLayout>
    );
  }

  const completedIds = new Set((progress?.completedLessons || []).map(String));
  const currentLesson = lessons[activeIdx];

  return (
    <DashboardLayout title={moduleData.title} subtitle={moduleData.category?.name}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/student/academy')}>
            <ArrowLeft className="w-4 h-4" /> Back to Academy
          </Button>
          <div className="flex items-center gap-2">
            <Badge tone="navy">{moduleData.difficulty}</Badge>
            <Badge tone="slate">{moduleData.estimatedDuration}</Badge>
          </div>
        </div>

        {!hasAccess ? (
          <Card className="max-w-xl mx-auto text-center py-10">
            <Lock className="w-10 h-10 text-gold-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-navy-900">Premium Module</h2>
            <p className="text-sm text-charcoal-600 mt-2 mb-5">{moduleData.shortDescription}</p>
            <Button variant="gold" size="lg" loading={unlocking} onClick={handleUnlockPremium}>
              Unlock Module for ₹{moduleData.price}
            </Button>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Sidebar Lessons & PDFs */}
            <div className="lg:col-span-4 space-y-5">
              <Card>
                <ProgressBar
                  value={progress?.completionPercentage || 0}
                  label="Module Completion"
                />
                <div className="mt-4 space-y-1.5">
                  {lessons.map((lesson, idx) => {
                    const isDone = completedIds.has(lesson._id);
                    return (
                      <button
                        key={lesson._id}
                        onClick={() => setActiveIdx(idx)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center justify-between gap-2 transition-all ${
                          activeIdx === idx
                            ? 'bg-navy-900 text-white font-semibold'
                            : 'bg-ivory-50 text-charcoal-800 hover:bg-ivory-200'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {lesson.title}
                        </span>
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card>
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-gold-600" /> Downloadable PDF Notes
                </h3>
                {resources.length === 0 ? (
                  <p className="text-xs text-charcoal-500">No PDF notes attached to this module yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {resources.map((res) => (
                      <div
                        key={res._id}
                        className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-900 truncate">{res.title}</p>
                          <p className="text-[11px] text-charcoal-500">
                            {(res.fileSize / 1024).toFixed(1)} KB
                          </p>
                        </div>
                        <Button variant="gold" size="sm" onClick={() => handleDownloadPdf(res)}>
                          <Download className="w-3.5 h-3.5" /> PDF
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Lesson Reader */}
            <div className="lg:col-span-8">
              {currentLesson ? (
                <Card className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-ivory-200">
                    <div>
                      <Badge tone="gold">
                        Lesson {activeIdx + 1} of {lessons.length}
                      </Badge>
                      <h2 className="font-serif text-2xl font-bold text-navy-900 mt-2">
                        {currentLesson.title}
                      </h2>
                    </div>
                    <Button
                      variant={completedIds.has(currentLesson._id) ? 'ivory' : 'gold'}
                      size="sm"
                      onClick={() => handleMarkComplete(currentLesson._id)}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {completedIds.has(currentLesson._id) ? 'Completed' : 'Mark as Completed'}
                    </Button>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900 mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-gold-600" /> Concept Explanation
                    </h3>
                    <p className="text-charcoal-800 leading-relaxed whitespace-pre-line">
                      {currentLesson.explanation}
                    </p>
                  </div>

                  {(currentLesson.formulas || []).length > 0 && (
                    <div className="p-4 rounded-xl bg-navy-950 text-ivory-100 space-y-1.5">
                      <p className="text-xs uppercase tracking-wider text-gold-400 font-bold">
                        Key Formulas / Complexity
                      </p>
                      {currentLesson.formulas.map((f, i) => (
                        <p key={i} className="text-sm font-mono">
                          • {f}
                        </p>
                      ))}
                    </div>
                  )}

                  {(currentLesson.examples || []).length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900">
                        Worked Examples
                      </h3>
                      {currentLesson.examples.map((ex, i) => (
                        <div key={i} className="p-4 rounded-xl bg-ivory-50 border border-ivory-300">
                          <p className="font-semibold text-navy-900 text-sm mb-1">{ex.title}</p>
                          <p className="text-sm text-charcoal-700">{ex.content}</p>
                          {ex.code && (
                            <pre className="mt-2 p-3 rounded-lg bg-navy-950 text-ivory-100 text-xs overflow-x-auto">
                              <code>{ex.code}</code>
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {(currentLesson.importantPoints || []).length > 0 && (
                    <div className="p-4 rounded-xl bg-gold-400/10 border border-gold-400/30">
                      <p className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-2">
                        <Lightbulb className="w-4 h-4 text-gold-600" /> Important Takeaways
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-charcoal-700">
                        {currentLesson.importantPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {currentLesson.summary && (
                    <div className="p-4 rounded-xl bg-ivory-100 border border-ivory-200">
                      <p className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                        Summary
                      </p>
                      <p className="text-sm text-navy-900">{currentLesson.summary}</p>
                    </div>
                  )}

                  {(currentLesson.practiceQuestions || []).length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-navy-900">
                        Quick Practice Check
                      </h3>
                      {currentLesson.practiceQuestions.map((pq, i) => (
                        <details
                          key={i}
                          className="p-3.5 rounded-xl bg-ivory-50 border border-ivory-200 text-sm"
                        >
                          <summary className="font-semibold text-navy-900 cursor-pointer">
                            Q{i + 1}: {pq.prompt}
                          </summary>
                          <p className="mt-2 text-emerald-700 font-semibold">Answer: {pq.answer}</p>
                          {pq.explanation && <p className="text-charcoal-600 mt-1">{pq.explanation}</p>}
                        </details>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-ivory-200">
                    <Button
                      variant="outline"
                      disabled={activeIdx === 0}
                      onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                    >
                      <ArrowLeft className="w-4 h-4" /> Previous Lesson
                    </Button>
                    <Button
                      variant="primary"
                      disabled={activeIdx >= lessons.length - 1}
                      onClick={() => setActiveIdx((i) => Math.min(lessons.length - 1, i + 1))}
                    >
                      Next Lesson <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card>No lessons have been added to this module yet.</Card>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ModuleReaderPage;
