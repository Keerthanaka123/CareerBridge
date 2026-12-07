import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api, { resolveAssetUrl } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const StudentProfilePage = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    college: '',
    degree: '',
    branch: '',
    graduationYear: '',
    skillsText: '',
    careerGoal: '',
    bio: '',
    linkedInUrl: '',
    githubUrl: '',
  });

  useEffect(() => {
    api
      .get('/student/profile')
      .then((res) => {
        const p = res.data.profile;
        setForm({
          fullName: p.user?.fullName || '',
          college: p.college || '',
          degree: p.degree || '',
          branch: p.branch || '',
          graduationYear: p.graduationYear || '',
          skillsText: (p.skills || []).join(', '),
          careerGoal: p.careerGoal || '',
          bio: p.bio || '',
          linkedInUrl: p.linkedInUrl || '',
          githubUrl: p.githubUrl || '',
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.put('/student/profile', {
        ...form,
        skills,
      });
      if (res.data.profile?.user) {
        updateUser({ ...user, fullName: res.data.profile.user.fullName });
      }
      toast.success('Student profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await api.post('/student/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser({ ...user, avatar: res.data.avatar });
      toast.success('Profile photo updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Keep your academic and career details updated">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <Card className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-4 pb-6 mb-6 border-b border-ivory-200">
            {user?.avatar ? (
              <img
                src={resolveAssetUrl(user.avatar)}
                alt={user.fullName}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-gold-400"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl navy-gradient text-gold-400 text-xl font-bold flex items-center justify-center">
                {user?.fullName?.charAt(0)?.toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="font-bold text-navy-900">{user?.fullName}</h2>
              <p className="text-xs text-charcoal-500">
                {user?.email} · {user?.phone}
              </p>
              <label className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 bg-ivory-200 hover:bg-ivory-300 px-3 py-1.5 rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Change Photo
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <Input
                label="Career Goal"
                value={form.careerGoal}
                onChange={(e) => setForm({ ...form, careerGoal: e.target.value })}
              />
              <Input
                label="College / University"
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
              />
              <Input
                label="Degree"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
              />
              <Input
                label="Branch / Department"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              />
              <Input
                label="Graduation Year"
                type="number"
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
              />
              <Input
                label="LinkedIn URL"
                value={form.linkedInUrl}
                onChange={(e) => setForm({ ...form, linkedInUrl: e.target.value })}
              />
              <Input
                label="GitHub URL"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
              />
            </div>

            <Input
              label="Skills (comma-separated)"
              value={form.skillsText}
              onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
              placeholder="JavaScript, React, SQL, DSA"
            />

            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1.5">Bio</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <Button type="submit" variant="gold" loading={saving}>
              Save Profile Changes
            </Button>
          </form>
        </Card>
      )}
    </DashboardLayout>
  );
};

export default StudentProfilePage;
