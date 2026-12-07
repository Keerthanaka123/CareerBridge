import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminQuizzesPage = () => {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    topic: '',
    difficulty: 'Mixed',
    timeLimitMinutes: 15,
    selectedQuestions: [],
  });

  const loadData = async () => {
    const [cRes, qRes, zRes] = await Promise.all([
      api.get('/academy/categories'),
      api.get('/practice/questions'),
      api.get('/practice/quizzes'),
    ]);
    const cats = cRes.data.categories || [];
    setCategories(cats);
    if (cats.length && !form.category) setForm((f) => ({ ...f, category: cats[0]._id }));
    setQuestions(qRes.data.questions || []);
    setQuizzes(zRes.data.quizzes || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const toggleQ = (id) => {
    setForm((prev) => ({
      ...prev,
      selectedQuestions: prev.selectedQuestions.includes(id)
        ? prev.selectedQuestions.filter((x) => x !== id)
        : [...prev.selectedQuestions, id],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.selectedQuestions.length) {
      toast.error('Select at least one question from the bank.');
      return;
    }
    try {
      await api.post('/practice/quizzes', {
        title: form.title,
        description: form.description,
        category: form.category,
        topic: form.topic,
        difficulty: form.difficulty,
        timeLimitMinutes: Number(form.timeLimitMinutes),
        questions: form.selectedQuestions,
      });
      toast.success('Quiz created!');
      setForm({ ...form, title: '', description: '', topic: '', selectedQuestions: [] });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quiz.');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/practice/quizzes/${id}`);
    toast.info('Quiz deleted.');
    loadData();
  };

  return (
    <DashboardLayout title="Quiz Management" subtitle="Build topic quizzes from your Question Bank">
      <div className="space-y-6">
        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-gold-600" /> Create Curated Quiz
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Quiz Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <Input
                label="Topic"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                required
              />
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
                label="Time Limit (mins)"
                type="number"
                min={1}
                value={form.timeLimitMinutes}
                onChange={(e) => setForm({ ...form, timeLimitMinutes: e.target.value })}
              />
            </div>

            <Input
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <div>
              <p className="text-sm font-medium text-navy-900 mb-2">
                Select Questions ({form.selectedQuestions.length} selected)
              </p>
              <div className="max-h-48 overflow-y-auto space-y-1.5 border border-ivory-200 rounded-xl p-3 bg-ivory-50">
                {questions.map((q) => (
                  <label key={q._id} className="flex items-start gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.selectedQuestions.includes(q._id)}
                      onChange={() => toggleQ(q._id)}
                      className="mt-0.5"
                    />
                    <span>
                      <strong>[{q.topic}]</strong> {q.questionText}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <Button type="submit" variant="gold">
              Create Quiz
            </Button>
          </form>
        </Card>

        <Card padding="p-4">
          <Table
            columns={[
              { key: 'title', label: 'Title' },
              { key: 'topic', label: 'Topic' },
              { key: 'questionCount', label: 'Questions' },
              { key: 'timeLimitMinutes', label: 'Duration (m)' },
              {
                key: 'actions',
                label: 'Action',
                render: (r) => (
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(r._id)}>
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  </Button>
                ),
              },
            ]}
            data={quizzes}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminQuizzesPage;
