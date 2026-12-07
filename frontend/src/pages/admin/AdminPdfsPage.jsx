import React, { useEffect, useState } from 'react';
import { FileUp, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminPdfsPage = () => {
  const toast = useToast();
  const [modules, setModules] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [moduleId, setModuleId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mRes, rRes] = await Promise.all([
        api.get('/academy/modules', { params: { includeUnpublished: true } }),
        api.get('/academy/resources'),
      ]);
      const mods = mRes.data.modules || [];
      setModules(mods);
      if (mods.length && !moduleId) setModuleId(mods[0]._id);
      setResources(rRes.data.resources || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !moduleId) {
      toast.error('Select a learning module and a PDF file.');
      return;
    }
    setUploading(true);
    const fd = new FormData();
    fd.append('moduleId', moduleId);
    fd.append('title', title || file.name);
    fd.append('description', description);
    fd.append('pdf', file);

    try {
      await api.post('/academy/resources/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('PDF study notes uploaded!');
      setTitle('');
      setDescription('');
      setFile(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'PDF upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/academy/resources/${id}`);
      toast.info('PDF deleted.');
      loadData();
    } catch {
      toast.error('Failed to delete resource.');
    }
  };

  return (
    <DashboardLayout title="PDF Resource Uploads" subtitle="Upload downloadable PDF notes and attach them to learning modules">
      <div className="space-y-6">
        <Card className="max-w-2xl">
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <FileUp className="w-5 h-5 text-gold-600" /> Upload New PDF Notes (Max 10 MB)
          </h2>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1">Associated Module</label>
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
              >
                {modules.map((m) => (
                  <option key={m._id} value={m._id}>{m.title}</option>
                ))}
              </select>
            </div>
            <Input
              label="PDF Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Time & Work Formula Sheet"
              required
            />
            <Input
              label="Short Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional summary"
            />
            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1">Select PDF File (.pdf)</label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
                className="block w-full text-sm text-charcoal-600"
              />
            </div>
            <Button type="submit" variant="gold" loading={uploading}>
              Upload PDF Resource
            </Button>
          </form>
        </Card>

        <Card padding="p-4">
          <h3 className="text-base font-bold text-navy-900 mb-3">Uploaded PDFs</h3>
          {loading ? (
            <LoadingSpinner />
          ) : (
            <Table
              columns={[
                { key: 'title', label: 'Title' },
                { key: 'module', label: 'Module', render: (r) => r.module?.title },
                { key: 'fileSize', label: 'Size', render: (r) => `${(r.fileSize / 1024).toFixed(1)} KB` },
                { key: 'downloadCount', label: 'Downloads' },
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
              data={resources}
            />
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminPdfsPage;
