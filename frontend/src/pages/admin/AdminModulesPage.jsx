import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Eye, EyeOff, BookOpen } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminModulesPage = () => {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);

  const [catName, setCatName] = useState('');
  const [modModal, setModModal] = useState(false);
  const [lessonModal, setLessonModal] = useState(null);

  const [modForm, setModForm] = useState({
    category: '',
    title: '',
    shortDescription: '',
    difficulty: 'Beginner',
    estimatedDuration: '45 mins',
    isPremium: false,
    price: 0,
  });

  const [lessonForm, setLessonForm] = useState({
    title: '',
    explanation: '',
    formulasText: '',
    importantPointsText: '',
    summary: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([
        api.get('/academy/categories'),
        api.get('/academy/modules', { params: { includeUnpublished: true } }),
      ]);
      const cats = cRes.data.categories || [];
      setCategories(cats);
      if (cats.length && !modForm.category) {
        setModForm((f) => ({ ...f, category: cats[0]._id }));
      }
      setModules(mRes.data.modules || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const createCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await api.post('/academy/categories', { name: catName.trim() });
      toast.success('Category created!');
      setCatName('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category.');
    }
  };

  const createModule = async (e) => {
    e.preventDefault();
    try {
      await api.post('/academy/modules', modForm);
      toast.success('Module created!');
      setModModal(false);
      setModForm({ ...modForm, title: '', shortDescription: '', isPremium: false, price: 0 });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create module.');
    }
  };

  const togglePublish = async (mod) => {
    try {
      await api.put(`/academy/modules/${mod._id}`, { isPublished: !mod.isPublished });
      toast.success(`Module ${!mod.isPublished ? 'published' : 'unpublished'}.`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    }
  };

  const deleteModule = async (id) => {
    try {
      await api.delete(`/academy/modules/${id}`);
      toast.info('Module deleted.');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    }
  };

  const addLesson = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/academy/modules/${lessonModal._id}/lessons`, {
        title: lessonForm.title,
        explanation: lessonForm.explanation,
        formulas: lessonForm.formulasText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        importantPoints: lessonForm.importantPointsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        summary: lessonForm.summary,
      });
      toast.success('Lesson added to module!');
      setLessonModal(null);
      setLessonForm({ title: '', explanation: '', formulasText: '', importantPointsText: '', summary: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add lesson.');
    }
  };

  return (
    <DashboardLayout title="Learning Module Management" subtitle="Create categories, modules, and detailed lessons">
      <div className="space-y-6">
        <Card className="flex flex-wrap items-end justify-between gap-4">
          <form onSubmit={createCategory} className="flex flex-wrap items-end gap-3 flex-1">
            <div className="min-w-[220px] flex-1 max-w-xs">
              <Input
                label="New Category Name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Cloud Computing"
              />
            </div>
            <Button type="submit" variant="outline">
              <Plus className="w-4 h-4" /> Add Category
            </Button>
          </form>
          <Button variant="gold" onClick={() => setModModal(true)}>
            <Plus className="w-4 h-4" /> Create Module
          </Button>
        </Card>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {modules.map((m) => (
              <Card key={m._id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge tone="navy">{m.category?.name}</Badge>
                      <Badge tone={m.isPublished ? 'green' : 'amber'}>
                        {m.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      {m.isPremium && <Badge tone="gold">₹{m.price}</Badge>}
                    </div>
                    <h3 className="font-bold text-navy-900">{m.title}</h3>
                  </div>
                </div>
                <p className="text-sm text-charcoal-600">{m.shortDescription}</p>
                <p className="text-xs text-charcoal-500">
                  {m.lessonCount || 0} Lessons · {m.difficulty} · {m.estimatedDuration}
                </p>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-ivory-200">
                  <Button variant="primary" size="sm" onClick={() => setLessonModal(m)}>
                    <BookOpen className="w-3.5 h-3.5" /> Add Lesson
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => togglePublish(m)}>
                    {m.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {m.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => deleteModule(m._id)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={modModal} onClose={() => setModModal(false)} title="Create Learning Module">
        <form onSubmit={createModule} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-navy-900 mb-1">Category</label>
            <select
              value={modForm.category}
              onChange={(e) => setModForm({ ...modForm, category: e.target.value })}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <Input
            label="Module Title"
            value={modForm.title}
            onChange={(e) => setModForm({ ...modForm, title: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-navy-900 mb-1">Short Description</label>
            <textarea
              rows={2}
              required
              value={modForm.shortDescription}
              onChange={(e) => setModForm({ ...modForm, shortDescription: e.target.value })}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1">Difficulty</label>
              <select
                value={modForm.difficulty}
                onChange={(e) => setModForm({ ...modForm, difficulty: e.target.value })}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <Input
              label="Estimated Duration"
              value={modForm.estimatedDuration}
              onChange={(e) => setModForm({ ...modForm, estimatedDuration: e.target.value })}
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={modForm.isPremium}
                onChange={(e) => setModForm({ ...modForm, isPremium: e.target.checked })}
              />
              Premium Module
            </label>
            {modForm.isPremium && (
              <Input
                label="Price (₹)"
                type="number"
                min={1}
                value={modForm.price}
                onChange={(e) => setModForm({ ...modForm, price: Number(e.target.value) })}
              />
            )}
          </div>
          <Button type="submit" variant="gold" className="w-full">
            Save Module
          </Button>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(lessonModal)}
        onClose={() => setLessonModal(null)}
        title={`Add Lesson to ${lessonModal?.title || ''}`}
      >
        <form onSubmit={addLesson} className="space-y-4">
          <Input
            label="Lesson Title"
            value={lessonForm.title}
            onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-navy-900 mb-1">Detailed Explanation</label>
            <textarea
              rows={4}
              required
              value={lessonForm.explanation}
              onChange={(e) => setLessonForm({ ...lessonForm, explanation: e.target.value })}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy-900 mb-1">Formulas (one per line)</label>
            <textarea
              rows={2}
              value={lessonForm.formulasText}
              onChange={(e) => setLessonForm({ ...lessonForm, formulasText: e.target.value })}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-navy-900 mb-1">Important Points (one per line)</label>
            <textarea
              rows={2}
              value={lessonForm.importantPointsText}
              onChange={(e) => setLessonForm({ ...lessonForm, importantPointsText: e.target.value })}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm"
            />
          </div>
          <Input
            label="Lesson Summary"
            value={lessonForm.summary}
            onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })}
          />
          <Button type="submit" variant="gold" className="w-full">
            Add Lesson
          </Button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default AdminModulesPage;
