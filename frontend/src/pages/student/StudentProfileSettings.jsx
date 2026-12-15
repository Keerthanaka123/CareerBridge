import { useState, useEffect } from 'react';
import { Download, Save, BellRing, FileText } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Card,
  Input,
  Textarea,
  Button,
  LoadingSpinner,
  EmptyState,
  Badge,
} from '../../components/common/UI';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function StudentProfilePage() {
  const { refreshMe } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    college: '',
    degree: '',
    branch: '',
    graduationYear: '',
    skills: '',
    careerGoal: '',
    bio: '',
  });

  useEffect(() => {
    api
      .get('/student/profile')
      .then(({ data }) => {
        setForm({
          fullName: data.user?.fullName || '',
          email: data.user?.email || '',
          phone: data.user?.phone || '',
          college: data.profile?.college || '',
          degree: data.profile?.degree || '',
          branch: data.profile?.branch || '',
          graduationYear: data.profile?.graduationYear || '',
          skills: (data.profile?.skills || []).join(', '),
          careerGoal: data.profile?.careerGoal || '',
          bio: data.profile?.bio || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/student/profile', form);
      await refreshMe();
      showToast('Student profile updated!', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="My Profile">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile">
      <Card className="max-w-3xl">
        <h2 className="text-xl font-bold text-[#0B1D3A] mb-1">Academic & Career Profile</h2>
        <p className="text-sm text-slate-500 mb-6">
          Keep your skills and career goals updated for personalized preparation.
        </p>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <Input label="Email Address" value={form.email} disabled />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Phone Number" value={form.phone} disabled />
            <Input
              label="College / University"
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              placeholder="e.g., RV College of Engineering"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Input
              label="Degree"
              value={form.degree}
              onChange={(e) => setForm({ ...form, degree: e.target.value })}
            />
            <Input
              label="Branch"
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
            />
            <Input
              label="Graduation Year"
              type="number"
              value={form.graduationYear}
              onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
              placeholder="2027"
            />
          </div>
          <Input
            label="Skills (comma-separated)"
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            placeholder="JavaScript, React, Node.js, DSA, SQL"
          />
          <Input
            label="Target Career Role"
            value={form.careerGoal}
            onChange={(e) => setForm({ ...form, careerGoal: e.target.value })}
            placeholder="Software Engineer / Data Analyst"
          />
          <Textarea
            label="Short Bio"
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
          <Button type="submit" loading={saving}>
            <Save className="w-4 h-4" /> Save Profile
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}

export function StudentDownloadsPage() {
  const [downloads, setDownloads] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get('/student/downloads')
      .then(({ data }) => setDownloads(data.downloads || []))
      .finally(() => setLoading(false));
  }, []);

  const triggerDownload = async (resource) => {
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
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to download PDF.', 'error');
    }
  };

  return (
    <DashboardLayout title="My Downloads">
      {loading ? (
        <LoadingSpinner />
      ) : downloads.length === 0 ? (
        <EmptyState
          title="No PDFs downloaded yet"
          description="Download study notes inside any Learning Academy module and they will appear here for quick re-access."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {downloads.map((d, idx) => (
            <Card key={idx} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[#C59B27] mb-2">
                  <FileText className="w-5 h-5" />
                  <Badge tone="navy">{d.resource?.module?.title || 'Study Notes'}</Badge>
                </div>
                <h3 className="font-bold text-[#0B1D3A] text-sm">{d.resource?.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Downloaded on {new Date(d.downloadedAt).toLocaleDateString('en-IN')}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => triggerDownload(d.resource)}>
                <Download className="w-4 h-4" /> Download Again
              </Button>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function NotificationSettingsPage() {
  const { user, refreshMe } = useAuth();
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState({
    emailTransactional: user?.notificationPreferences?.emailTransactional ?? true,
    smsTransactional: user?.notificationPreferences?.smsTransactional ?? true,
    promotionalOptIn: user?.notificationPreferences?.promotionalOptIn ?? false,
  });
  const [saving, setSaving] = useState(false);

  const savePrefs = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/preferences', prefs);
      await refreshMe();
      showToast('Notification preferences saved.', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not update preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Account Settings">
      <Card className="max-w-xl">
        <div className="flex items-center gap-2.5 mb-2">
          <BellRing className="w-5 h-5 text-[#C59B27]" />
          <h2 className="text-xl font-bold text-[#0B1D3A]">Notification Preferences</h2>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Control how CareerBridge contacts you for bookings, payment receipts, and announcements.
        </p>
        <form onSubmit={savePrefs} className="space-y-4">
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E8DFD0] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.emailTransactional}
              onChange={(e) => setPrefs({ ...prefs, emailTransactional: e.target.checked })}
              className="mt-1"
            />
            <div>
              <p className="text-sm font-semibold text-[#0B1D3A]">Transactional Email Alerts</p>
              <p className="text-xs text-slate-500">Booking confirmations, payment receipts, and security updates.</p>
            </div>
          </label>
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E8DFD0] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.smsTransactional}
              onChange={(e) => setPrefs({ ...prefs, smsTransactional: e.target.checked })}
              className="mt-1"
            />
            <div>
              <p className="text-sm font-semibold text-[#0B1D3A]">SMS Appointment & Payment Reminders</p>
              <p className="text-xs text-slate-500">Receive timely SMS alerts on your verified mobile number.</p>
            </div>
          </label>
          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E8DFD0] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.promotionalOptIn}
              onChange={(e) => setPrefs({ ...prefs, promotionalOptIn: e.target.checked })}
              className="mt-1"
            />
            <div>
              <p className="text-sm font-semibold text-[#0B1D3A]">Career Tips & Event Updates (Optional)</p>
              <p className="text-xs text-slate-500">Opt in to receive webinar announcements and new module alerts.</p>
            </div>
          </label>
          <Button type="submit" loading={saving}>
            Save Preferences
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}
