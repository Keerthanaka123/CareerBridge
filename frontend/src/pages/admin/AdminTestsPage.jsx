import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Table from '../../components/common/Table';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminTestsPage = () => {
  const toast = useToast();
  const [questions, setQuestions] = useState([]);
  const [tests, setTests] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'Full-Length Placement',
    durationMinutes: 30,
    totalMarks: 10,
    isPremium: false,
    price: 0,
    selectedQuestions: [],
  });

  const loadData = async () => {
    const [qRes, tRes] = await Promise.all([api.get('/practice/questions'), api.get('/tests')]);
    setQuestions(qRes.data.questions || []);
    setTests(tRes.data.tests || []);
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
      toast.error('Select at least one question for the mock test.');
      return;
    }
    try {
      await api.post('/tests', {
        title: form.title,
        description: form.description,
        type: form.type,
        durationMinutes: Number(form.durationMinutes),
        totalMarks: Number(form.totalMarks),
        isPremium: form.isPremium,
        price: form.isPremium ? Number(form.price) : 0,
        questions: form.selectedQuestions,
      });
      toast.success('Mock test created!');
      setForm({ ...form, title: '', description: '', selectedQuestions: [] });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create test.');
    }
  };

  const toggleAvailability = async (t) => {
    await api.put(`/tests/${t._id}`, { isAvailable: !t.isAvailable });
    toast.success(`Test ${!t.isAvailable ? 'enabled' : 'disabled'}.`);
    loadData();
  };

  const handleDelete = async (id) => {
    await api.delete(`/tests/${id}`);
    toast.info('Mock test deleted.');
    loadData();
  };

  return (
    <DashboardLayout title="Mock Test Management" subtitle="Create timed placement tests and configure free or premium access">
      <div className="space-y-6">
        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-gold-600" /> Create Mock Test
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                label="Test Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1">Test Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                >
                  <option value="Aptitude">Aptitude</option>
                  <option value="Technical">Technical</option>
                  <option value="Programming">Programming</option>
                  <option value="Logical Reasoning">Logical Reasoning</option>
                  <option value="Full-Length Placement">Full-Length Placement</option>
                </select>
              </div>
              <Input
                label="Duration (mins)"
                type="number"
                min={5}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              />
              <Input
                label="Total Marks"
                type="number"
                min={1}
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
              />
            </div>

            <Input
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isPremium}
                  onChange={(e) => setForm({ ...form, isPremium: e.target.checked })}
                />
                Premium Paid Assessment
              </label>
              {form.isPremium && (
                <div className="w-40">
                  <Input
                    label="Price (₹)"
                    type="number"
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
              )}
            </div>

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
              Create Mock Test
            </Button>
          </form>
        </Card>

        <Card padding="p-4">
          <Table
            columns={[
              { key: 'title', label: 'Title' },
              { key: 'type', label: 'Type' },
              { key: 'questionCount', label: 'Questions' },
              { key: 'durationMinutes', label: 'Duration (m)' },
              {
                key: 'isPremium',
                label: 'Access',
                render: (t) => <Badge tone={t.isPremium ? 'gold' : 'green'}>{t.isPremium ? `₹${t.price}` : 'Free'}</Badge>,
              },
              {
                key: 'actions',
                label: 'Actions',
                render: (t) => (
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => toggleAvailability(t)}>
                      {t.isAvailable ? 'Disable' : 'Enable'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(t._id)}>
                      <Trash2 className="w-4 h-4 text-rose-600" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={tests}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminTestsPage;
