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

const AdminPuzzlesPage = () => {
  const toast = useToast();
  const [puzzles, setPuzzles] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category: 'Logical Reasoning',
    difficulty: 'Medium',
    prompt: '',
    hint: '',
    answer: '',
    explanation: '',
    points: 25,
    isDailyPuzzle: false,
  });

  const loadPuzzles = () => {
    api
      .get('/puzzles')
      .then((res) => setPuzzles(res.data.puzzles || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadPuzzles();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/puzzles', {
        ...form,
        hints: form.hint ? [form.hint] : [],
        points: Number(form.points),
      });
      toast.success('Puzzle created!');
      setForm({
        title: '',
        category: 'Logical Reasoning',
        difficulty: 'Medium',
        prompt: '',
        hint: '',
        answer: '',
        explanation: '',
        points: 25,
        isDailyPuzzle: false,
      });
      loadPuzzles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add puzzle.');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/puzzles/${id}`);
    toast.info('Puzzle deleted.');
    loadPuzzles();
  };

  return (
    <DashboardLayout title="Puzzle Management" subtitle="Add and curate daily puzzles and brain teasers">
      <div className="space-y-6">
        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5 text-gold-600" /> Add Puzzle
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid sm:grid-cols-4 gap-4">
              <Input
                label="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                >
                  <option value="Number Puzzles">Number Puzzles</option>
                  <option value="Logical Reasoning">Logical Reasoning</option>
                  <option value="Pattern Recognition">Pattern Recognition</option>
                  <option value="Coding Puzzles">Coding Puzzles</option>
                  <option value="Brain Teasers">Brain Teasers</option>
                </select>
              </div>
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
              <Input
                label="Points"
                type="number"
                min={5}
                value={form.points}
                onChange={(e) => setForm({ ...form, points: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1">Puzzle Prompt</label>
              <textarea
                rows={2}
                required
                value={form.prompt}
                onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Input label="Hint (Optional)" value={form.hint} onChange={(e) => setForm({ ...form, hint: e.target.value })} />
              <Input label="Expected Answer" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} required />
              <Input label="Explanation" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} required />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isDailyPuzzle}
                onChange={(e) => setForm({ ...form, isDailyPuzzle: e.target.checked })}
              />
              Set as Active Daily Puzzle
            </label>

            <Button type="submit" variant="gold">
              Save Puzzle
            </Button>
          </form>
        </Card>

        <Card padding="p-4">
          <Table
            columns={[
              { key: 'title', label: 'Title' },
              { key: 'category', label: 'Category' },
              { key: 'difficulty', label: 'Difficulty' },
              { key: 'points', label: 'Points' },
              {
                key: 'isDailyPuzzle',
                label: 'Daily',
                render: (p) => (p.isDailyPuzzle ? <Badge tone="gold">Daily</Badge> : '—'),
              },
              {
                key: 'actions',
                label: 'Action',
                render: (p) => (
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(p._id)}>
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  </Button>
                ),
              },
            ]}
            data={puzzles}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminPuzzlesPage;
