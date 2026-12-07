import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api, { resolveAssetUrl } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SVC_CATEGORIES = ['Mock Interview', 'Resume Review', 'Career Guidance', '1-on-1 Mentoring', 'Technical Prep'];

const MentorProfilePage = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    title: '',
    company: '',
    qualifications: '',
    experienceYears: 1,
    expertiseText: '',
    bio: '',
    linkedInUrl: '',
  });
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [approvalStatus, setApprovalStatus] = useState('pending');

  useEffect(() => {
    api
      .get('/mentors/dashboard')
      .then((res) => {
        const p = res.data.profile;
        setApprovalStatus(p.approvalStatus);
        setForm({
          fullName: p.user?.fullName || '',
          title: p.title || '',
          company: p.company || '',
          qualifications: p.qualifications || '',
          experienceYears: p.experienceYears || 1,
          expertiseText: (p.expertise || []).join(', '),
          bio: p.bio || '',
          linkedInUrl: p.linkedInUrl || '',
        });
        setServices(p.services || []);
        setSlots(p.availabilitySlots || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const addService = () => {
    setServices((prev) => [
      ...prev,
      {
        title: '1-on-1 Mentorship Session',
        category: '1-on-1 Mentoring',
        description: '',
        durationMinutes: 45,
        price: 299,
        isActive: true,
      },
    ]);
  };

  const addSlot = () => {
    setSlots((prev) => [
      ...prev,
      { dayOfWeek: 'Saturday', startTime: '11:00', endTime: '12:00', isAvailable: true },
    ]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const expertise = form.expertiseText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.put('/mentors/profile', {
        ...form,
        expertise,
        services,
        availabilitySlots: slots,
      });
      if (res.data.profile?.user) {
        updateUser({ ...user, fullName: res.data.profile.user.fullName });
      }
      toast.success('Mentor profile, services, and slots saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save mentor profile.');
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
      const res = await api.post('/mentors/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser({ ...user, avatar: res.data.avatar });
      toast.success('Profile picture uploaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Mentor Profile & Slots">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Mentor Profile, Services & Availability"
      subtitle="Configure your mentorship offerings and weekly booking slots"
    >
      <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-5 border-b border-ivory-200">
            <div className="flex items-center gap-4">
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
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 bg-ivory-200 px-3 py-1.5 rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Photo
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </label>
              </div>
            </div>
            <Badge tone={approvalStatus === 'approved' ? 'green' : approvalStatus === 'pending' ? 'amber' : 'red'}>
              Status: {approvalStatus}
            </Badge>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <Input
              label="Professional Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Senior Software Engineer"
            />
            <Input
              label="Company / Organization"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
            <Input
              label="Qualifications"
              value={form.qualifications}
              onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
              placeholder="e.g. M.Tech CSE, B.E. ISE"
            />
            <Input
              label="Experience (Years)"
              type="number"
              min={0}
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
            />
            <Input
              label="LinkedIn URL"
              value={form.linkedInUrl}
              onChange={(e) => setForm({ ...form, linkedInUrl: e.target.value })}
            />
          </div>

          <div className="mt-4 space-y-4">
            <Input
              label="Areas of Expertise (comma-separated)"
              value={form.expertiseText}
              onChange={(e) => setForm({ ...form, expertiseText: e.target.value })}
              placeholder="DSA, Resume Review, Mock Interviews, System Design"
            />
            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1.5">Professional Bio</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </Card>

        {/* Services */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">Mentorship Services & Pricing</h3>
            <Button type="button" variant="outline" size="sm" onClick={addService}>
              <Plus className="w-4 h-4" /> Add Service
            </Button>
          </div>
          <div className="space-y-3">
            {services.map((svc, idx) => (
              <div
                key={svc._id || idx}
                className="p-4 rounded-xl bg-ivory-50 border border-ivory-200 grid sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <Input
                    label="Service Title"
                    value={svc.title}
                    onChange={(e) => {
                      const next = [...services];
                      next[idx].title = e.target.value;
                      setServices(next);
                    }}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Category</label>
                  <select
                    value={svc.category}
                    onChange={(e) => {
                      const next = [...services];
                      next[idx].category = e.target.value;
                      setServices(next);
                    }}
                    className="w-full rounded-xl border border-ivory-300 bg-white px-2.5 py-2.5 text-sm"
                  >
                    {SVC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Mins"
                    type="number"
                    min={15}
                    value={svc.durationMinutes}
                    onChange={(e) => {
                      const next = [...services];
                      next[idx].durationMinutes = Number(e.target.value);
                      setServices(next);
                    }}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Price (₹)"
                    type="number"
                    min={0}
                    value={svc.price}
                    onChange={(e) => {
                      const next = [...services];
                      next[idx].price = Number(e.target.value);
                      setServices(next);
                    }}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setServices(services.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Availability Slots */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-navy-900">Weekly Available Time Slots</h3>
            <Button type="button" variant="outline" size="sm" onClick={addSlot}>
              <Plus className="w-4 h-4" /> Add Slot
            </Button>
          </div>
          <div className="space-y-3">
            {slots.map((slot, idx) => (
              <div
                key={slot._id || idx}
                className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 grid sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold text-navy-900 mb-1">Day</label>
                  <select
                    value={slot.dayOfWeek}
                    onChange={(e) => {
                      const next = [...slots];
                      next[idx].dayOfWeek = e.target.value;
                      setSlots(next);
                    }}
                    className="w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Start Time"
                  type="time"
                  value={slot.startTime}
                  onChange={(e) => {
                    const next = [...slots];
                    next[idx].startTime = e.target.value;
                    setSlots(next);
                  }}
                />
                <Input
                  label="End Time"
                  type="time"
                  value={slot.endTime}
                  onChange={(e) => {
                    const next = [...slots];
                    next[idx].endTime = e.target.value;
                    setSlots(next);
                  }}
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSlots(slots.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Button type="submit" variant="gold" size="lg" loading={saving}>
          Save Mentor Profile
        </Button>
      </form>
    </DashboardLayout>
  );
};

export default MentorProfilePage;
