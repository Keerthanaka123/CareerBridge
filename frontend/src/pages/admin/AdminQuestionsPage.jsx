import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Table from '../../components/common/Table';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminQuestionsPage = () => {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    category: '',
    topic: '',
    difficulty: 'Medium',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctOptionIndex: 0,
    explanation: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, qRes] = await Promise.all([
        api.get('/academy/categories'),
        api.get('/practice/questions'),
      ]);
      const cats = cRes.data.categories || [];
      setCategories(cats);
      if (cats.length && !form.category) setForm((f) => ({ ...f, category: cats[0]._id }));
      setQuestions(qRes.data.questions || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const options = [form.opt0, form.opt1, form.opt2, form.opt3].map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) {
      toast.error('Provide at least 2 options.');
      return;
    }
    try {
      await api.post('/practice/questions', {
        category: form.category,
        topic: form.topic,
        difficulty: form.difficulty,
        questionText: form.questionText,
        options,
        correctOptionIndex: Number(form.correctOptionIndex),
        explanation: form.explanation,
      });
      toast.success('MCQ added to Question Bank!');
      setForm({
        ...form,
        topic: '',
        questionText: '',
        opt0: '',
        opt1: '',
        opt2: '',
        opt3: '',
        explanation: '',
      });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add question.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/practice/questions/${id}`);
      toast.info('Question deleted.');
      loadData();
    } catch {
      toast.error('Delete failed.');
    }
  };

  return (
    <DashboardLayout title="Question Bank" subtitle="Add and manage MCQs for Practice Zone quizzes and Mock Tests">
      <div className="space-y-6">
        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-gold-600" /> Add New MCQ
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <Input
                label="Topic"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder="e.g. Percentages, Arrays"
                required
              />
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            <Input
              label="Question Text"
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

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1">Correct Option</label>
                <select
                  value={form.correctOptionIndex}
                  onChange={(e) => setForm({ ...form, correctOptionIndex: Number(e.target.value) })}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                >
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>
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
              Save MCQ to Question Bank
            </Button>
          </form>
        </Card>

        <Card padding="p-4">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <Table
              columns={[
                { key: 'topic', label: 'Topic' },
                { key: 'questionText', label: 'Question' },
                { key: 'difficulty', label: 'Difficulty', render: (q) => <Badge tone="navy">{q.difficulty}</Badge> },
                {
                  key: 'actions',
                  label: 'Action',
                  render: (q) => (
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(q._id)}>
                      <Trash2 className="w-4 h-4 text-rose-600" />
                    </Button>
                  ),
                },
              ]}
              data={questions}
            />
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminQuestionsPage;
