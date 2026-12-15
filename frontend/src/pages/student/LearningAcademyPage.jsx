import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Sparkles,
  FileText,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Navbar from '../../components/layout/Navbar';
import {
  Card,
  Badge,
  Button,
  ProgressBar,
  LoadingSpinner,
  EmptyState,
  ErrorAlert,
} from '../../components/common/UI';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function PortalOrPublicWrapper({ title, children }) {
  const { user } = useAuth();
  if (user) {
    return <DashboardLayout title={title}>{children}</DashboardLayout>;
  }
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

export function LearningAcademyPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [modules, setModules] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, modRes] = await Promise.all([
        api.get('/learning/categories'),
        api.get('/learning/modules', {
          params: {
            ...(selectedCat ? { category: selectedCat } : {}),
            ...(difficulty ? { difficulty } : {}),
            ...(search ? { search } : {}),
          },
        }),
      ]);
      setCategories(catRes.data.categories || []);
      setModules(modRes.data.modules || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load Learning Academy.');
    } finally {
      setLoading(false);
    }
  }, [selectedCat, difficulty, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const basePath = user?.role === 'student' ? '/student/academy' : '/academy';

  return (
    <PortalOrPublicWrapper title="Learning Academy">
      <div className="space-y-6">
        <div className="cb-navy-gradient text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Badge tone="gold">Structured Career Curriculum</Badge>
            <h2 className="text-2xl font-bold mt-2">Explore Learning Modules & Study PDFs</h2>
            <p className="text-sm text-slate-300 mt-1">
              Master Aptitude, Programming, DSA, Reasoning, Technical & HR Interviews.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search modules..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-300 focus:outline-none focus:border-[#DFB94A]"
            />
          </div>
        </div>

        {/* Category Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => setSelectedCat('')}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
              selectedCat === ''
                ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                : 'bg-white border-[#E8DFD0] text-[#0B1D3A] hover:border-[#C59B27]'
            }`}
          >
            <p className="text-sm font-bold">All Categories</p>
            <p className={`text-xs mt-0.5 ${selectedCat === '' ? 'text-[#DFB94A]' : 'text-slate-500'}`}>
              Browse full catalog
            </p>
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              onClick={() => setSelectedCat(selectedCat === cat._id ? '' : cat._id)}
              className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                selectedCat === cat._id
                  ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                  : 'bg-white border-[#E8DFD0] text-[#0B1D3A] hover:border-[#C59B27]'
              }`}
            >
              <p className="text-sm font-bold line-clamp-1">{cat.name}</p>
              <p
                className={`text-xs mt-0.5 ${
                  selectedCat === cat._id ? 'text-[#DFB94A]' : 'text-slate-500'
                }`}
              >
                {cat.moduleCount} module{cat.moduleCount === 1 ? '' : 's'}
              </p>
            </button>
          ))}
        </div>

        {/* Difficulty Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {['', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
            <button
              key={lvl || 'all'}
              onClick={() => setDifficulty(lvl)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                difficulty === lvl
                  ? 'bg-[#C59B27] text-[#0B1D3A]'
                  : 'bg-white border border-[#E8DFD0] text-slate-600 hover:bg-[#FAF7F2]'
              }`}
            >
              {lvl || 'All Levels'}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <ErrorAlert message={error} onRetry={loadData} />
        ) : modules.length === 0 ? (
          <EmptyState title="No modules matched your filters" description="Try clearing your search or selecting another category." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((mod) => (
              <Card key={mod._id} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Badge tone="navy">{mod.category?.name}</Badge>
                    <Badge tone={mod.isPremium ? 'gold' : 'green'}>
                      {mod.isPremium ? `Premium ₹${mod.price}` : 'Free'}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1D3A]">{mod.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3">{mod.shortDescription}</p>
                  {mod.userProgress && (
                    <div className="mt-4">
                      <ProgressBar value={mod.userProgress.progressPercent} label="Your Progress" />
                    </div>
                  )}
                </div>
                <div className="mt-5 pt-4 border-t border-[#F4EFE6] flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {mod.estimatedDurationMinutes}m
                    </span>
                    <span>{mod.lessonCount} lessons</span>
                  </div>
                  <Link to={`${basePath}/${mod._id}`}>
                    <Button size="sm" variant="primary">
                      Open
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PortalOrPublicWrapper>
  );
}

export function ModuleDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mcqFeedback, setMcqFeedback] = useState({});

  const loadModule = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/learning/modules/${id}`);
      setDetails(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load module details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadModule();
  }, [loadModule]);

  const markLessonCompleted = async (lessonId, isAlreadyCompleted) => {
    if (!user) {
      showToast('Please log in to save your learning progress.', 'info');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/learning/modules/${id}/lessons/${lessonId}/complete`, {
        action: isAlreadyCompleted ? 'uncomplete' : 'complete',
      });
      setDetails((prev) => ({ ...prev, progress: data.progress }));
      showToast(isAlreadyCompleted ? 'Lesson unmarked.' : 'Lesson marked complete!', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not update progress.', 'error');
    }
  };

  const downloadPdf = async (resource) => {
    if (!user) {
      showToast('Please log in to download PDF study resources.', 'info');
      navigate('/login');
      return;
    }
    try {
      const response = await api.get(`/learning/resources/${resource._id}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', resource.fileName || 'CareerBridge-Notes.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded ${resource.fileName}`, 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'PDF download failed.', 'error');
    }
  };

  const checkRelatedMcq = async (questionId, selectedOptionIndex) => {
    if (!user) {
      showToast('Log in to check practice MCQ answers.', 'info');
      return;
    }
    try {
      const { data } = await api.post('/practice/check-question', { questionId, selectedOptionIndex });
      setMcqFeedback((prev) => ({
        ...prev,
        [questionId]: { selectedOptionIndex, ...data },
      }));
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not check answer.', 'error');
    }
  };

  if (loading) {
    return (
      <PortalOrPublicWrapper title="Module Reader">
        <LoadingSpinner />
      </PortalOrPublicWrapper>
    );
  }

  if (error || !details) {
    return (
      <PortalOrPublicWrapper title="Module Reader">
        <ErrorAlert message={error} onRetry={loadModule} />
      </PortalOrPublicWrapper>
    );
  }

  const { module: mod, hasAccess, lessons, resources, relatedMcqs, progress } = details;
  const activeLesson = lessons[activeLessonIdx];
  const completedIds = new Set((progress?.completedLessons || []).map(String));

  return (
    <PortalOrPublicWrapper title={mod.title}>
      <div className="space-y-6">
        <Card className="cb-navy-gradient text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <Badge tone="gold">{mod.category?.name}</Badge>
                <Badge tone="navy" className="!bg-white/15 !text-white">
                  {mod.difficulty}
                </Badge>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold">{mod.title}</h2>
              <p className="text-sm text-slate-200">{mod.shortDescription}</p>
            </div>
            {user && (
              <div className="w-full sm:w-56 bg-white/10 p-4 rounded-xl">
                <ProgressBar value={progress?.progressPercent || 0} label="Module Completion" />
              </div>
            )}
          </div>
        </Card>

        {!hasAccess ? (
          <Card className="text-center py-12 space-y-4">
            <Lock className="w-10 h-10 text-[#C59B27] mx-auto" />
            <h3 className="text-xl font-bold text-[#0B1D3A]">Premium Learning Module</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Unlock this module for ₹{mod.price} to read all detailed lessons, examples, and
              downloadable PDF study notes.
            </p>
            <Button
              variant="gold"
              onClick={() =>
                navigate(user ? `/student/payments?type=premium_module&ref=${mod._id}` : '/login')
              }
            >
              {user ? `Unlock for ₹${mod.price}` : 'Log In to Unlock'}
            </Button>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Lesson Sidebar */}
            <div className="lg:col-span-4 space-y-4">
              <Card className="space-y-3">
                <h3 className="font-bold text-[#0B1D3A] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#C59B27]" /> Lessons ({lessons.length})
                </h3>
                <div className="space-y-2">
                  {lessons.map((l, idx) => {
                    const isDone = completedIds.has(String(l._id));
                    return (
                      <button
                        key={l._id}
                        onClick={() => setActiveLessonIdx(idx)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                          activeLessonIdx === idx
                            ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                            : 'bg-[#FAF7F2]/60 border-[#E8DFD0] text-[#0B1D3A] hover:border-[#C59B27]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs opacity-75">Lesson {l.order}</p>
                          <p className="text-sm font-semibold truncate">{l.title}</p>
                        </div>
                        {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </Card>

              {/* Downloadable PDFs */}
              <Card className="space-y-3">
                <h3 className="font-bold text-[#0B1D3A] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#C59B27]" /> PDF Resources
                </h3>
                {resources.length === 0 ? (
                  <p className="text-xs text-slate-500">No PDF notes attached yet.</p>
                ) : (
                  resources.map((res) => (
                    <div key={res._id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0] space-y-2">
                      <p className="text-sm font-semibold text-[#0B1D3A]">{res.title}</p>
                      <p className="text-xs text-slate-500">
                        {Math.max(1, Math.round(res.fileSizeBytes / 1024))} KB • {res.downloadCount} downloads
                      </p>
                      <Button size="sm" variant="gold" className="w-full" onClick={() => downloadPdf(res)}>
                        <Download className="w-3.5 h-3.5" /> Download PDF
                      </Button>
                    </div>
                  ))
                )}
              </Card>
            </div>

            {/* Active Lesson Reader */}
            <div className="lg:col-span-8 space-y-6">
              {activeLesson ? (
                <Card className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DFD0]">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#946F0E]">
                        Lesson {activeLesson.order} • {activeLesson.estimatedMinutes} mins
                      </p>
                      <h3 className="text-2xl font-bold text-[#0B1D3A] mt-1">{activeLesson.title}</h3>
                    </div>
                    <Button
                      size="sm"
                      variant={completedIds.has(String(activeLesson._id)) ? 'success' : 'outline'}
                      onClick={() =>
                        markLessonCompleted(activeLesson._id, completedIds.has(String(activeLesson._id)))
                      }
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {completedIds.has(String(activeLesson._id)) ? 'Completed' : 'Mark Completed'}
                    </Button>
                  </div>

                  <div className="prose max-w-none text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeLesson.explanation}
                  </div>

                  {activeLesson.formulas?.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#0B1D3A]/5 border border-[#0B1D3A]/15 space-y-2">
                      <h4 className="text-sm font-bold text-[#0B1D3A]">Key Formulas</h4>
                      {activeLesson.formulas.map((f, idx) => (
                        <div key={idx} className="text-sm">
                          <span className="font-semibold text-[#0B1D3A]">{f.name}: </span>
                          <code className="px-2 py-0.5 rounded bg-white border border-[#E8DFD0] text-[#946F0E]">
                            {f.formula}
                          </code>
                          {f.note && <span className="text-xs text-slate-500 ml-2">({f.note})</span>}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeLesson.examples?.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-[#0B1D3A]">Worked Examples</h4>
                      {activeLesson.examples.map((ex, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0] space-y-2">
                          <p className="font-semibold text-sm text-[#0B1D3A]">{ex.title}</p>
                          <p className="text-sm text-slate-700">
                            <strong>Problem:</strong> {ex.problem}
                          </p>
                          <p className="text-sm text-emerald-800">
                            <strong>Solution:</strong> {ex.solution}
                          </p>
                          {ex.codeSnippet && (
                            <pre className="p-3 rounded-lg bg-[#0B1D3A] text-amber-200 text-xs overflow-x-auto">
                              {ex.codeSnippet}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeLesson.importantPoints?.length > 0 && (
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                      <h4 className="text-sm font-bold text-[#0B1D3A] flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#C59B27]" /> Important Points & Summary
                      </h4>
                      <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                        {activeLesson.importantPoints.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                      {activeLesson.summary && (
                        <p className="text-xs text-slate-600 pt-2 border-t border-amber-200">
                          {activeLesson.summary}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[#E8DFD0]">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={activeLessonIdx === 0}
                      onClick={() => setActiveLessonIdx((i) => Math.max(0, i - 1))}
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous Lesson
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={activeLessonIdx >= lessons.length - 1}
                      onClick={() => setActiveLessonIdx((i) => Math.min(lessons.length - 1, i + 1))}
                    >
                      Next Lesson <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ) : (
                <EmptyState title="No lessons in this module yet" />
              )}

              {/* Related Practice MCQs */}
              {relatedMcqs.length > 0 && (
                <Card className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0B1D3A]">Related Practice Questions</h3>
                  {relatedMcqs.map((q, qIdx) => {
                    const fb = mcqFeedback[q._id];
                    return (
                      <div key={q._id} className="p-4 rounded-xl border border-[#E8DFD0] space-y-2.5">
                        <p className="text-sm font-semibold text-[#0B1D3A]">
                          Q{qIdx + 1}. {q.questionText}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = fb?.selectedOptionIndex === oIdx;
                            const isRight = fb && fb.correctOptionIndex === oIdx;
                            return (
                              <button
                                key={oIdx}
                                onClick={() => checkRelatedMcq(q._id, oIdx)}
                                className={`p-2.5 rounded-lg border text-left text-xs font-medium transition cursor-pointer ${
                                  isRight
                                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                                    : selected && !fb.isCorrect
                                    ? 'bg-rose-50 border-rose-400 text-rose-900'
                                    : 'bg-white border-[#E2D9C8] hover:border-[#C59B27]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {fb && (
                          <p className="text-xs text-slate-600 bg-[#FAF7F2] p-2.5 rounded-lg">
                            <strong>Explanation:</strong> {fb.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </PortalOrPublicWrapper>
  );
}
