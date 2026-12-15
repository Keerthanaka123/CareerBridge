import { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  IndianRupee,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  StatCard,
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  LoadingSpinner,
  EmptyState,
} from '../../components/common/UI';
import api, { getBackendOrigin } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function useMentorData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/mentor/dashboard');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, reload: load };
}

export function MentorDashboardPage() {
  const { data, loading, reload } = useMentorData();
  const { showToast } = useToast();

  if (loading) {
    return (
      <DashboardLayout title="Mentor Dashboard">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const { profile, stats, bookings } = data || {};
  const pendingBookings = (bookings || []).filter((b) => b.status === 'pending');

  const updateBooking = async (bookingId, status) => {
    try {
      await api.put(`/mentor/bookings/${bookingId}/status`, { status });
      showToast(`Booking ${status}!`, 'success');
      reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Action failed.', 'error');
    }
  };

  return (
    <DashboardLayout title="Mentor Dashboard">
      <div className="space-y-6">
        {profile?.approvalStatus !== 'approved' && (
          <div className="p-4 rounded-2xl border border-amber-300 bg-amber-50 flex items-start gap-3 text-amber-900 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-bold">
                Profile Approval Status: {profile?.approvalStatus?.toUpperCase()}
              </p>
              <p className="mt-0.5">
                Students can only discover and book mentors after an administrator approves your
                profile. Complete your profile, services, and time slots while awaiting review!
              </p>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Pending Requests"
            value={stats?.pendingRequestsCount || 0}
            icon={Clock}
            accent="gold"
          />
          <StatCard
            title="Upcoming Sessions"
            value={stats?.upcomingSessionsCount || 0}
            icon={Calendar}
            accent="navy"
          />
          <StatCard
            title="Completed Sessions"
            value={stats?.completedSessionsCount || 0}
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatCard
            title="Total Earnings"
            value={`₹${stats?.totalEarnings || 0}`}
            subtitle={`Rating: ${stats?.ratingAverage || 0} (${stats?.ratingCount || 0} reviews)`}
            icon={IndianRupee}
            accent="gold"
          />
        </div>

        <Card>
          <h2 className="text-lg font-bold text-[#0B1D3A] mb-4">Incoming Booking Requests</h2>
          {pendingBookings.length === 0 ? (
            <EmptyState
              title="No pending booking requests"
              description="New student booking requests will appear here for your acceptance."
            />
          ) : (
            <div className="space-y-3">
              {pendingBookings.map((b) => (
                <div
                  key={b._id}
                  className="p-4 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-bold text-[#0B1D3A]">{b.serviceTitle}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Student: {b.student?.fullName} ({b.student?.email}) • {b.date} at {b.startTime}–{b.endTime}
                    </p>
                    {b.notes && <p className="text-xs text-slate-500 mt-1">Note: "{b.notes}"</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="success" onClick={() => updateBooking(b._id, 'confirmed')}>
                      Accept
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => updateBooking(b._id, 'rejected')}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function MentorProfilePage() {
  const { user, refreshMe } = useAuth();
  const { data, loading, reload } = useMentorData();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    professionalTitle: '',
    company: '',
    qualifications: '',
    experienceYears: 1,
    expertise: '',
    bio: '',
    linkedinUrl: '',
  });

  useEffect(() => {
    if (data?.profile) {
      setForm({
        fullName: user?.fullName || '',
        professionalTitle: data.profile.professionalTitle || '',
        company: data.profile.company || '',
        qualifications: data.profile.qualifications || '',
        experienceYears: data.profile.experienceYears || 1,
        expertise: (data.profile.expertise || []).join(', '),
        bio: data.profile.bio || '',
        linkedinUrl: data.profile.linkedinUrl || '',
      });
    }
  }, [data, user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/mentor/profile', form);
      await refreshMe();
      await reload();
      showToast('Mentor profile updated!', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    setUploadingAvatar(true);
    try {
      await api.post('/mentor/profile/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await reload();
      showToast('Profile picture uploaded!', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Upload failed.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Mentor Profile">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const avatarSrc = data?.profile?.profilePicture
    ? `${getBackendOrigin()}${data.profile.profilePicture}`
    : null;

  return (
    <DashboardLayout title="My Profile & Expertise">
      <Card className="max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center gap-4 pb-6 border-b border-[#E8DFD0]">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={user?.fullName}
              className="w-20 h-20 rounded-full object-cover border-2 border-[#C59B27]"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-[#0B1D3A] text-[#DFB94A] flex items-center justify-center text-2xl font-bold">
              {user?.fullName?.charAt(0)}
            </div>
          )}
          <div>
            <h2 className="text-lg font-bold text-[#0B1D3A]">{user?.fullName}</h2>
            <p className="text-xs text-slate-500 mb-2">
              Approval: <Badge tone={data?.profile?.approvalStatus === 'approved' ? 'green' : 'amber'}>{data?.profile?.approvalStatus}</Badge>
            </p>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2D9C8] text-xs font-semibold text-[#0B1D3A] hover:bg-[#FAF7F2] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingAvatar ? 'Uploading...' : 'Upload Profile Photo'}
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
              label="Professional Title"
              value={form.professionalTitle}
              onChange={(e) => setForm({ ...form, professionalTitle: e.target.value })}
              placeholder="e.g., Senior Software Engineer"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <Input
              label="Company / Organization"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
            <Input
              label="Qualifications"
              value={form.qualifications}
              onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
              placeholder="e.g., M.Tech CSE"
            />
            <Input
              label="Experience (Years)"
              type="number"
              min="0"
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
            />
          </div>
          <Input
            label="Areas of Expertise (comma-separated)"
            value={form.expertise}
            onChange={(e) => setForm({ ...form, expertise: e.target.value })}
            placeholder="DSA, System Design, HR Interview Preparation, Resume Review"
          />
          <Input
            label="LinkedIn Profile URL"
            value={form.linkedinUrl}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/in/..."
          />
          <Textarea
            label="Mentor Bio"
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Describe how you help students prepare for placements..."
          />
          <Button type="submit" loading={saving}>Save Mentor Profile</Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}

export function MentorServicesSlotsPage() {
  const { data, loading, reload } = useMentorData();
  const { showToast } = useToast();
  const [svc, setSvc] = useState({
    title: '',
    category: 'Mock Interview',
    description: '',
    durationMinutes: 45,
    price: 299,
  });
  const [slot, setSlot] = useState({ date: '', startTime: '17:00', endTime: '17:45' });

  const addService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/mentor/services', svc);
      showToast('Service added!', 'success');
      setSvc({ title: '', category: 'Mock Interview', description: '', durationMinutes: 45, price: 299 });
      reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not add service.', 'error');
    }
  };

  const removeService = async (id) => {
    await api.delete(`/mentor/services/${id}`);
    showToast('Service deleted.', 'info');
    reload();
  };

  const addSlot = async (e) => {
    e.preventDefault();
    try {
      await api.post('/mentor/slots', slot);
      showToast('Time slot added!', 'success');
      reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not add slot.', 'error');
    }
  };

  const removeSlot = async (id) => {
    try {
      await api.delete(`/mentor/slots/${id}`);
      showToast('Slot removed.', 'info');
      reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Cannot remove slot.', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Services & Time Slots">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Services & Time Slots">
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-5">
          <h2 className="text-lg font-bold text-[#0B1D3A]">Mentorship Services</h2>
          <form onSubmit={addService} className="space-y-3 p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0]">
            <Input
              label="Service Title"
              value={svc.title}
              onChange={(e) => setSvc({ ...svc, title: e.target.value })}
              placeholder="e.g., 1-on-1 Technical Mock Interview"
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <Select
                label="Category"
                value={svc.category}
                onChange={(e) => setSvc({ ...svc, category: e.target.value })}
              >
                <option value="Mock Interview">Mock Interview</option>
                <option value="Resume Review">Resume Review</option>
                <option value="Career Guidance">Career Guidance</option>
                <option value="Technical Mentoring">Technical Mentoring</option>
                <option value="DSA Coaching">DSA Coaching</option>
              </Select>
              <Input
                label="Mins"
                type="number"
                value={svc.durationMinutes}
                onChange={(e) => setSvc({ ...svc, durationMinutes: e.target.value })}
              />
              <Input
                label="Price (₹)"
                type="number"
                min="0"
                value={svc.price}
                onChange={(e) => setSvc({ ...svc, price: e.target.value })}
              />
            </div>
            <Textarea
              label="Description"
              rows={2}
              value={svc.description}
              onChange={(e) => setSvc({ ...svc, description: e.target.value })}
              required
            />
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> Add Service
            </Button>
          </form>

          <div className="space-y-2.5">
            {(data?.profile?.services || []).map((s) => (
              <div key={s._id} className="p-3.5 rounded-xl border border-[#E8DFD0] flex justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-[#0B1D3A]">{s.title}</p>
                  <p className="text-xs text-slate-500">
                    {s.category} • {s.durationMinutes} mins • {s.price === 0 ? 'Free' : `₹${s.price}`}
                  </p>
                </div>
                <button onClick={() => removeService(s._id)} className="text-rose-500 hover:text-rose-700">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-5">
          <h2 className="text-lg font-bold text-[#0B1D3A]">Available Time Slots</h2>
          <form onSubmit={addSlot} className="space-y-3 p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0]">
            <div className="grid grid-cols-3 gap-2">
              <Input
                label="Date"
                type="date"
                value={slot.date}
                onChange={(e) => setSlot({ ...slot, date: e.target.value })}
                required
              />
              <Input
                label="Start"
                type="time"
                value={slot.startTime}
                onChange={(e) => setSlot({ ...slot, startTime: e.target.value })}
                required
              />
              <Input
                label="End"
                type="time"
                value={slot.endTime}
                onChange={(e) => setSlot({ ...slot, endTime: e.target.value })}
                required
              />
            </div>
            <Button type="submit" size="sm" variant="gold">
              <Plus className="w-4 h-4" /> Add Available Slot
            </Button>
          </form>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {(data?.profile?.availableSlots || []).map((sl) => (
              <div key={sl._id} className="p-3 rounded-xl border border-[#E8DFD0] flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#0B1D3A]">
                    {sl.date} • {sl.startTime} – {sl.endTime}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={sl.isBooked ? 'amber' : 'green'}>
                    {sl.isBooked ? 'Booked' : 'Open'}
                  </Badge>
                  {!sl.isBooked && (
                    <button onClick={() => removeSlot(sl._id)} className="text-rose-500 hover:text-rose-700">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function MentorBookingsPage() {
  const { data, loading, reload } = useMentorData();
  const { showToast } = useToast();
  const [meetingLinks, setMeetingLinks] = useState({});

  const updateStatus = async (bookingId, status) => {
    try {
      await api.put(`/mentor/bookings/${bookingId}/status`, {
        status,
        meetingLink: meetingLinks[bookingId] || '',
      });
      showToast(`Session updated to ${status}.`, 'success');
      reload();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Action failed.', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Bookings & Sessions">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Bookings & Sessions">
      <div className="space-y-4">
        {(data?.bookings || []).length === 0 ? (
          <EmptyState title="No bookings yet" description="Once students book your sessions, they will appear here." />
        ) : (
          data.bookings.map((b) => (
            <Card key={b._id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-[#0B1D3A]">{b.serviceTitle}</h3>
                  <Badge
                    tone={
                      b.status === 'completed'
                        ? 'green'
                        : b.status === 'confirmed'
                        ? 'navy'
                        : b.status === 'rejected' || b.status === 'cancelled'
                        ? 'red'
                        : 'amber'
                    }
                  >
                    {b.status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Student: {b.student?.fullName} • {b.date} ({b.startTime}–{b.endTime}) •{' '}
                  {b.price === 0 ? 'Free' : `₹${b.price} (${b.paymentStatus})`}
                </p>
                {b.notes && <p className="text-xs text-slate-500 mt-1">Notes: {b.notes}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'pending' && (
                  <>
                    <input
                      type="url"
                      placeholder="Optional meet link"
                      value={meetingLinks[b._id] || ''}
                      onChange={(e) => setMeetingLinks({ ...meetingLinks, [b._id]: e.target.value })}
                      className="px-3 py-1.5 rounded-lg border border-[#E2D9C8] text-xs"
                    />
                    <Button size="sm" variant="success" onClick={() => updateStatus(b._id, 'confirmed')}>
                      Accept
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => updateStatus(b._id, 'rejected')}>
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </Button>
                  </>
                )}
                {b.status === 'confirmed' && (
                  <Button size="sm" variant="gold" onClick={() => updateStatus(b._id, 'completed')}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function MentorReviewsPage() {
  const { data, loading } = useMentorData();

  if (loading) {
    return (
      <DashboardLayout title="Reviews & Earnings">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Reviews & Earnings">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-3 gap-4">
          <StatCard title="Total Earnings" value={`₹${data?.stats?.totalEarnings || 0}`} icon={IndianRupee} accent="gold" />
          <StatCard title="Average Rating" value={data?.stats?.ratingAverage || 0} icon={Star} accent="gold" />
          <StatCard title="Completed Sessions" value={data?.stats?.completedSessionsCount || 0} icon={CheckCircle2} accent="emerald" />
        </div>
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-[#0B1D3A]">Student Reviews</h2>
          {(data?.reviews || []).length === 0 ? (
            <EmptyState title="No reviews yet" description="Verified student reviews appear here after completed sessions." />
          ) : (
            data.reviews.map((r) => (
              <div key={r._id} className="p-4 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/50">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-[#0B1D3A]">{r.student?.fullName}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#946F0E]">
                    <Star className="w-3.5 h-3.5 fill-[#DFB94A] text-[#DFB94A]" /> {r.rating}/5
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{r.serviceTitle}</p>
                <p className="text-sm text-slate-700 mt-2">{r.comment}</p>
              </div>
            ))
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
