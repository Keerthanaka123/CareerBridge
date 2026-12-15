import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, FileUp, Eye, EyeOff } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  Table,
  LoadingSpinner,
} from '../../components/common/UI';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function AdminModulesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);

  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [modForm, setModForm] = useState({
    category: '',
    title: '',
    shortDescription: '',
    difficulty: 'Beginner',
    estimatedDurationMinutes: 45,
    isPremium: false,
    price: 0,
  });
  const [lessonForm, setLessonForm] = useState({
    moduleId: '',
    title: '',
    explanation: '',
    summary: '',
    importantPoints: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([
        api.get('/learning/categories'),
        api.get('/admin/modules'),
      ]);
      const cats = cRes.data.categories || [];
      setCategories(cats);
      setModules(mRes.data.modules || []);
      if (cats.length && !modForm.category) {
        setModForm((f) => ({ ...f, category: cats[0]._id }));
      }
      if (mRes.data.modules?.length && !lessonForm.moduleId) {
        setLessonForm((f) => ({ ...f, moduleId: mRes.data.modules[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', catForm);
      showToast('Category created.', 'success');
      setCatForm({ name: '', description: '' });
      load();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error creating category.', 'error');
    }
  };

  const createModule = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/modules', modForm);
      showToast('Module created.', 'success');
      setModForm({ ...modForm, title: '', shortDescription: '' });
      load();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error creating module.', 'error');
    }
  };

  const addLesson = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/modules/${lessonForm.moduleId}/lessons`, lessonForm);
      showToast('Lesson added!', 'success');
      setLessonForm({ ...lessonForm, title: '', explanation: '', summary: '', importantPoints: '' });
      load();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error adding lesson.', 'error');
    }
  };

  const togglePublish = async (mod) => {
    await api.put(`/admin/modules/${mod._id}`, { isPublished: !mod.isPublished });
    showToast(`Module ${mod.isPublished ? 'unpublished' : 'published'}.`, 'info');
    load();
  };

  return (
    <DashboardLayout title="Learning Module Management">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="space-y-3">
              <h3 className="font-bold text-[#0B1D3A]">Create Category</h3>
              <form onSubmit={createCategory} className="space-y-3">
                <Input
                  label="Category Name"
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  required
                />
                <Textarea
                  label="Description"
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                />
                <Button type="submit" size="sm">
                  <Plus className="w-4 h-4" /> Add Category
                </Button>
              </form>
            </Card>

            <Card className="space-y-3">
              <h3 className="font-bold text-[#0B1D3A]">Add Learning Module</h3>
              <form onSubmit={createModule} className="space-y-3">
                <Select
                  label="Category"
                  value={modForm.category}
                  onChange={(e) => setModForm({ ...modForm, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Module Title"
                  value={modForm.title}
                  onChange={(e) => setModForm({ ...modForm, title: e.target.value })}
                  required
                />
                <Textarea
                  label="Short Description"
                  rows={2}
                  value={modForm.shortDescription}
                  onChange={(e) => setModForm({ ...modForm, shortDescription: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    label="Difficulty"
                    value={modForm.difficulty}
                    onChange={(e) => setModForm({ ...modForm, difficulty: e.target.value })}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </Select>
                  <Input
                    label="Price (₹0 = Free)"
                    type="number"
                    min="0"
                    value={modForm.price}
                    onChange={(e) =>
                      setModForm({
                        ...modForm,
                        price: Number(e.target.value),
                        isPremium: Number(e.target.value) > 0,
                      })
                    }
                  />
                </div>
                <Button type="submit" size="sm" variant="gold">
                  <Plus className="w-4 h-4" /> Create Module
                </Button>
              </form>
            </Card>

            <Card className="space-y-3">
              <h3 className="font-bold text-[#0B1D3A]">Add Lesson to Module</h3>
              <form onSubmit={addLesson} className="space-y-3">
                <Select
                  label="Target Module"
                  value={lessonForm.moduleId}
                  onChange={(e) => setLessonForm({ ...lessonForm, moduleId: e.target.value })}
                >
                  {modules.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Lesson Title"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  required
                />
                <Textarea
                  label="Detailed Explanation"
                  rows={3}
                  value={lessonForm.explanation}
                  onChange={(e) => setLessonForm({ ...lessonForm, explanation: e.target.value })}
                  required
                />
                <Button type="submit" size="sm">
                  <Plus className="w-4 h-4" /> Add Lesson
                </Button>
              </form>
            </Card>
          </div>

          <Table
            data={modules}
            columns={[
              { header: 'Module Title', accessor: 'title' },
              { header: 'Category', render: (m) => m.category?.name },
              { header: 'Lessons', render: (m) => m.lessons?.length || 0 },
              {
                header: 'Status',
                render: (m) => (
                  <Badge tone={m.isPublished ? 'green' : 'amber'}>
                    {m.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                ),
              },
              {
                header: 'Toggle',
                render: (m) => (
                  <Button size="sm" variant="outline" onClick={() => togglePublish(m)}>
                    {m.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {m.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                ),
              },
            ]}
          />
        </div>
      )}
    </DashboardLayout>
  );
}

export function AdminPdfUploadsPage() {
  const { showToast } = useToast();
  const [modules, setModules] = useState([]);
  const [resources, setResources] = useState([]);
  const [moduleId, setModuleId] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const [mRes, rRes] = await Promise.all([api.get('/admin/modules'), api.get('/learning/resources')]);
    setModules(mRes.data.modules || []);
    setResources(rRes.data.resources || []);
    if (mRes.data.modules?.length && !moduleId) setModuleId(mRes.data.modules[0]._id);
  };

  useEffect(() => {
    load();
  }, []);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append('moduleId', moduleId);
    fd.append('title', title);
    fd.append('pdf', file);
    setUploading(true);
    try {
      await api.post('/learning/resources/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('PDF uploaded and attached to module!', 'success');
      setTitle('');
      setFile(null);
      load();
    } catch (err) {
      showToast(err?.response?.data?.message || 'PDF upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const remove = async (id) => {
    await api.delete(`/admin/resources/${id}`);
    showToast('PDF removed.', 'info');
    load();
  };

  return (
    <DashboardLayout title="PDF Resource Uploads">
      <div className="space-y-6">
        <Card className="max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-[#0B1D3A]">Upload Study Notes (PDF, max 10 MB)</h2>
          <form onSubmit={upload} className="space-y-3">
            <Select label="Learning Module" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
              {modules.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.title}
                </option>
              ))}
            </Select>
            <Input
              label="Resource Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., DSA Cheat Sheet PDF"
              required
            />
            <div>
              <label className="block text-sm font-medium text-[#0B1D3A] mb-1.5">Select PDF File</label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
                className="text-sm"
              />
            </div>
            <Button type="submit" variant="gold" loading={uploading}>
              <FileUp className="w-4 h-4" /> Upload PDF
            </Button>
          </form>
        </Card>

        <Table
          data={resources}
          columns={[
            { header: 'Title', accessor: 'title' },
            { header: 'Module', render: (r) => r.module?.title },
            { header: 'Size', render: (r) => `${Math.max(1, Math.round(r.fileSizeBytes / 1024))} KB` },
            { header: 'Downloads', accessor: 'downloadCount' },
            {
              header: 'Delete',
              render: (r) => (
                <button onClick={() => remove(r._id)} className="text-rose-600 hover:text-rose-800">
                  <Trash2 className="w-4 h-4" />
                </button>
              ),
            },
          ]}
        />
      </div>
    </DashboardLayout>
  );
}

export function AdminQuestionsPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [form, setForm] = useState({
    category: '',
    topic: '',
    difficulty: 'Easy',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctOptionIndex: 0,
    explanation: '',
  });

  const load = async () => {
    const [cRes, qRes] = await Promise.all([api.get('/learning/categories'), api.get('/admin/questions')]);
    setCategories(cRes.data.categories || []);
    setQuestions(qRes.data.questions || []);
    if (cRes.data.categories?.length && !form.category) {
      setForm((f) => ({ ...f, category: cRes.data.categories[0]._id }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addQuestion = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/questions', {
        category: form.category,
        topic: form.topic,
        difficulty: form.difficulty,
        questionText: form.questionText,
        options: [form.opt0, form.opt1, form.opt2, form.opt3],
        correctOptionIndex: Number(form.correctOptionIndex),
        explanation: form.explanation,
      });
      showToast('Question added to bank!', 'success');
      setForm({ ...form, questionText: '', opt0: '', opt1: '', opt2: '', opt3: '', explanation: '' });
      load();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Error creating question.', 'error');
    }
  };

  const remove = async (id) => {
    await api.delete(`/admin/questions/${id}`);
    showToast('Question deleted.', 'info');
    load();
  };

  return (
    <DashboardLayout title="Question Bank">
      <div className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-[#0B1D3A]">Add New MCQ</h2>
          <form onSubmit={addQuestion} className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <Select
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Topic"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                required
              />
              <Select
                label="Difficulty"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </div>
            <Textarea
              label="Question Text"
              rows={2}
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              required
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Option A" value={form.opt0} onChange={(e) => setForm({ ...form, opt0: e.target.value })} required />
              <Input label="Option B" value={form.opt1} onChange={(e) => setForm({ ...form, opt1: e.target.value })} required />
              <Input label="Option C" value={form.opt2} onChange={(e) => setForm({ ...form, opt2: e.target.value })} required />
              <Input label="Option D" value={form.opt3} onChange={(e) => setForm({ ...form, opt3: e.target.value })} required />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <Select
                label="Correct Option"
                value={form.correctOptionIndex}
                onChange={(e) => setForm({ ...form, correctOptionIndex: e.target.value })}
              >
                <option value={0}>Option A</option>
                <option value={1}>Option B</option>
                <option value={2}>Option C</option>
                <option value={3}>Option D</option>
              </Select>
              <div className="sm:col-span-2">
                <Input
                  label="Explanation"
                  value={form.explanation}
                  onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                  required
                />
              </div>
            </div>
            <Button type="submit" variant="gold">
              <Plus className="w-4 h-4" /> Add MCQ
            </Button>
          </form>
        </Card>

        <Table
          data={questions}
          columns={[
            { header: 'Question', render: (q) => <span className="line-clamp-2 max-w-md">{q.questionText}</span> },
            { header: 'Topic', accessor: 'topic' },
            { header: 'Difficulty', render: (q) => <Badge tone="navy">{q.difficulty}</Badge> },
            {
              header: 'Delete',
              render: (q) => (
                <button onClick={() => remove(q._id)} className="text-rose-600 hover:text-rose-800">
                  <Trash2 className="w-4 h-4" />
                </button>
              ),
            },
          ]}
        />
      </div>
    </DashboardLayout>
  );
}

export function AdminQuizzesTestsPuzzlesPage({ mode }) {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [items, setItems] = useState([]);

  const [quizForm, setQuizForm] = useState({ title: '', category: '', topic: '', timeLimitMinutes: 15, selectedQ: [] });
  const [testForm, setTestForm] = useState({
    title: '',
    type: 'Aptitude Test',
    durationMinutes: 30,
    totalMarks: 10,
    isPremium: false,
    price: 0,
    selectedQ: [],
  });
  const [puzzleForm, setPuzzleForm] = useState({
    title: '',
    category: 'Number puzzles',
    difficulty: 'Easy',
    prompt: '',
    hints: '',
    answer: '',
    explanation: '',
    points: 20,
    isDailyPuzzle: false,
  });

  const load = useCallback(async () => {
    const [cRes, qRes] = await Promise.all([api.get('/learning/categories'), api.get('/admin/questions')]);
    setCategories(cRes.data.categories || []);
    setQuestions(qRes.data.questions || []);
    if (cRes.data.categories?.length) {
      setQuizForm((f) => ({ ...f, category: f.category || cRes.data.categories[0]._id }));
    }
    if (mode === 'quizzes') {
      const res = await api.get('/admin/quizzes');
      setItems(res.data.quizzes || []);
    } else if (mode === 'tests') {
      const res = await api.get('/admin/tests');
      setItems(res.data.tests || []);
    } else {
      const res = await api.get('/admin/puzzles');
      setItems(res.data.puzzles || []);
    }
  }, [mode]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleQ = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const createQuiz = async (e) => {
    e.preventDefault();
    await api.post('/admin/quizzes', {
      title: quizForm.title,
      category: quizForm.category,
      topic: quizForm.topic,
      timeLimitMinutes: quizForm.timeLimitMinutes,
      questions: quizForm.selectedQ,
    });
    showToast('Quiz created!', 'success');
    setQuizForm({ ...quizForm, title: '', topic: '', selectedQ: [] });
    load();
  };

  const createTest = async (e) => {
    e.preventDefault();
    await api.post('/admin/tests', {
      title: testForm.title,
      type: testForm.type,
      durationMinutes: testForm.durationMinutes,
      totalMarks: testForm.totalMarks,
      isPremium: testForm.price > 0,
      price: testForm.price,
      questions: testForm.selectedQ,
    });
    showToast('Mock Test created!', 'success');
    setTestForm({ ...testForm, title: '', selectedQ: [] });
    load();
  };

  const createPuzzle = async (e) => {
    e.preventDefault();
    await api.post('/admin/puzzles', puzzleForm);
    showToast('Puzzle created!', 'success');
    setPuzzleForm({ ...puzzleForm, title: '', prompt: '', hints: '', answer: '', explanation: '' });
    load();
  };

  const title =
    mode === 'quizzes' ? 'Quiz Management' : mode === 'tests' ? 'Mock Test Management' : 'Puzzle Management';

  return (
    <DashboardLayout title={title}>
      <div className="space-y-6">
        {mode === 'quizzes' && (
          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">Create Quiz</h2>
            <form onSubmit={createQuiz} className="space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <Input label="Quiz Title" value={quizForm.title} onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })} required />
                <Select label="Category" value={quizForm.category} onChange={(e) => setQuizForm({ ...quizForm, category: e.target.value })}>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </Select>
                <Input label="Topic" value={quizForm.topic} onChange={(e) => setQuizForm({ ...quizForm, topic: e.target.value })} required />
              </div>
              <div className="max-h-40 overflow-y-auto border border-[#E8DFD0] rounded-xl p-3 space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">Select Questions ({quizForm.selectedQ.length})</p>
                {questions.map((q) => (
                  <label key={q._id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quizForm.selectedQ.includes(q._id)}
                      onChange={() => setQuizForm({ ...quizForm, selectedQ: toggleQ(quizForm.selectedQ, q._id) })}
                    />
                    <span className="truncate">{q.topic}: {q.questionText}</span>
                  </label>
                ))}
              </div>
              <Button type="submit" variant="gold">Create Quiz</Button>
            </form>
          </Card>
        )}

        {mode === 'tests' && (
          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">Create Mock Test</h2>
            <form onSubmit={createTest} className="space-y-3">
              <div className="grid sm:grid-cols-4 gap-3">
                <Input label="Test Title" value={testForm.title} onChange={(e) => setTestForm({ ...testForm, title: e.target.value })} required />
                <Select label="Test Type" value={testForm.type} onChange={(e) => setTestForm({ ...testForm, type: e.target.value })}>
                  <option value="Aptitude Test">Aptitude Test</option>
                  <option value="Technical Test">Technical Test</option>
                  <option value="Programming Assessment">Programming Assessment</option>
                  <option value="Logical Reasoning Test">Logical Reasoning Test</option>
                  <option value="Full-Length Placement Test">Full-Length Placement Test</option>
                </Select>
                <Input label="Duration (mins)" type="number" value={testForm.durationMinutes} onChange={(e) => setTestForm({ ...testForm, durationMinutes: e.target.value })} />
                <Input label="Price (₹0 = Free)" type="number" min="0" value={testForm.price} onChange={(e) => setTestForm({ ...testForm, price: Number(e.target.value) })} />
              </div>
              <div className="max-h-40 overflow-y-auto border border-[#E8DFD0] rounded-xl p-3 space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">Select Questions ({testForm.selectedQ.length})</p>
                {questions.map((q) => (
                  <label key={q._id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={testForm.selectedQ.includes(q._id)}
                      onChange={() => setTestForm({ ...testForm, selectedQ: toggleQ(testForm.selectedQ, q._id) })}
                    />
                    <span className="truncate">{q.topic}: {q.questionText}</span>
                  </label>
                ))}
              </div>
              <Button type="submit" variant="gold">Create Mock Test</Button>
            </form>
          </Card>
        )}

        {mode === 'puzzles' && (
          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">Add Interactive Puzzle</h2>
            <form onSubmit={createPuzzle} className="space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <Input label="Puzzle Title" value={puzzleForm.title} onChange={(e) => setPuzzleForm({ ...puzzleForm, title: e.target.value })} required />
                <Select label="Category" value={puzzleForm.category} onChange={(e) => setPuzzleForm({ ...puzzleForm, category: e.target.value })}>
                  <option value="Number puzzles">Number puzzles</option>
                  <option value="Logical reasoning">Logical reasoning</option>
                  <option value="Pattern recognition">Pattern recognition</option>
                  <option value="Coding puzzles">Coding puzzles</option>
                  <option value="Brain teasers">Brain teasers</option>
                </Select>
                <Select label="Difficulty" value={puzzleForm.difficulty} onChange={(e) => setPuzzleForm({ ...puzzleForm, difficulty: e.target.value })}>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </Select>
              </div>
              <Textarea label="Puzzle Prompt" rows={2} value={puzzleForm.prompt} onChange={(e) => setPuzzleForm({ ...puzzleForm, prompt: e.target.value })} required />
              <div className="grid sm:grid-cols-3 gap-3">
                <Input label="Answer" value={puzzleForm.answer} onChange={(e) => setPuzzleForm({ ...puzzleForm, answer: e.target.value })} required />
                <Input label="Points" type="number" value={puzzleForm.points} onChange={(e) => setPuzzleForm({ ...puzzleForm, points: e.target.value })} />
                <Input label="Hint (Optional)" value={puzzleForm.hints} onChange={(e) => setPuzzleForm({ ...puzzleForm, hints: e.target.value })} />
              </div>
              <Textarea label="Solution Explanation" rows={2} value={puzzleForm.explanation} onChange={(e) => setPuzzleForm({ ...puzzleForm, explanation: e.target.value })} required />
              <label className="flex items-center gap-2 text-xs font-medium text-[#0B1D3A]">
                <input type="checkbox" checked={puzzleForm.isDailyPuzzle} onChange={(e) => setPuzzleForm({ ...puzzleForm, isDailyPuzzle: e.target.checked })} />
                Set as Today's Daily Puzzle
              </label>
              <Button type="submit" variant="gold">Create Puzzle</Button>
            </form>
          </Card>
        )}

        <Table
          data={items}
          columns={[
            { header: 'Title', accessor: 'title' },
            { header: 'Type / Category', render: (i) => i.type || i.category?.name || i.category },
            {
              header: 'Details',
              render: (i) =>
                mode === 'puzzles'
                  ? `${i.difficulty} • ${i.points} pts`
                  : `${i.questions?.length || 0} Qs • ${i.durationMinutes || i.timeLimitMinutes} mins`,
            },
          ]}
        />
      </div>
    </DashboardLayout>
  );
}
