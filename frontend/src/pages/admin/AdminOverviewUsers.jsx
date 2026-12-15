import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  ShieldCheck,
  BookOpen,
  ClipboardList,
  CreditCard,
  HeartHandshake,
  CheckCircle2,
  XCircle,
  Search,
  UserPlus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  StatCard,
  Card,
  Badge,
  Button,
  Input,
  Table,
  LoadingSpinner,
  ErrorAlert,
} from '../../components/common/UI';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/overview');
      setData(res.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Admin Overview">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }
  if (error) {
    return (
      <DashboardLayout title="Admin Overview">
        <ErrorAlert message={error} onRetry={load} />
      </DashboardLayout>
    );
  }

  const { stats, recentRegistrations, charts, integrationsStatus } = data;

  return (
    <DashboardLayout title="Overview Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Students" value={stats.totalStudents} icon={Users} accent="navy" />
          <StatCard
            title="Total Mentors"
            value={stats.totalMentors}
            subtitle={`${stats.pendingApprovals} pending approvals`}
            icon={ShieldCheck}
            accent="gold"
          />
          <StatCard
            title="Learning Content"
            value={stats.totalModules}
            subtitle={`${stats.totalQuizzes} quizzes • ${stats.totalTests} tests • ${stats.totalPuzzles} puzzles`}
            icon={BookOpen}
            accent="navy"
          />
          <StatCard
            title="Verified Revenue"
            value={`₹${stats.totalRevenue}`}
            subtitle={`${stats.successfulPaymentsCount} payments • ₹${stats.totalDonationsAmount} donated`}
            icon={CreditCard}
            accent="emerald"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">Popular Learning Modules</h2>
            {charts.popularModules.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.popularModules}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD0" />
                    <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="learners" fill="#0B1D3A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-8 text-center">No module enrollments yet.</p>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-bold text-[#0B1D3A]">External Integration Status</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/60">
                <p className="font-semibold text-[#0B1D3A]">Razorpay (Test Mode)</p>
                <Badge tone={integrationsStatus.razorpayConfigured ? 'green' : 'amber'} className="mt-1">
                  {integrationsStatus.razorpayConfigured ? 'Configured' : 'Setup Needed'}
                </Badge>
              </div>
              <div className="p-3.5 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/60">
                <p className="font-semibold text-[#0B1D3A]">Gemini AI Chatbot</p>
                <Badge tone={integrationsStatus.aiConfigured ? 'green' : 'amber'} className="mt-1">
                  {integrationsStatus.aiConfigured ? 'Configured' : 'Setup Needed'}
                </Badge>
              </div>
              <div className="p-3.5 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/60">
                <p className="font-semibold text-[#0B1D3A]">Nodemailer SMTP</p>
                <Badge tone={integrationsStatus.smtpConfigured ? 'green' : 'amber'} className="mt-1">
                  {integrationsStatus.smtpConfigured ? 'Configured' : 'Preview Mode'}
                </Badge>
              </div>
              <div className="p-3.5 rounded-xl border border-[#E8DFD0] bg-[#FAF7F2]/60">
                <p className="font-semibold text-[#0B1D3A]">
                  SMS ({integrationsStatus.sms?.provider?.toUpperCase()})
                </p>
                <Badge tone={integrationsStatus.sms?.configured ? 'green' : 'amber'} className="mt-1">
                  {integrationsStatus.sms?.configured ? 'Configured' : 'Preview Mode'}
                </Badge>
              </div>
            </div>
            <div className="pt-2 text-xs text-slate-600 flex items-center justify-between">
              <span>Test Attempts Recorded: {stats.testParticipationCount}</span>
              <span>Avg Test Accuracy: {stats.averageStudentTestScore}%</span>
            </div>
          </Card>
        </div>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-[#0B1D3A]">Recent Registrations</h2>
          <Table
            data={recentRegistrations}
            columns={[
              { header: 'Name', accessor: 'fullName' },
              { header: 'Email', accessor: 'email' },
              { header: 'Role', render: (u) => <Badge tone="navy">{u.role}</Badge> },
              {
                header: 'Status',
                render: (u) => <Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>,
              },
              { header: 'Joined', render: (u) => new Date(u.createdAt).toLocaleDateString('en-IN') },
            ]}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/overview').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Reports & Analytics">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Reports & Analytics">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Test Participation" value={data?.stats?.testParticipationCount || 0} icon={ClipboardList} accent="navy" />
          <StatCard title="Avg Student Score" value={`${data?.stats?.averageStudentTestScore || 0}%`} icon={CheckCircle2} accent="emerald" />
          <StatCard title="Total Bookings" value={data?.stats?.totalBookings || 0} icon={Users} accent="gold" />
          <StatCard title="Donations Raised" value={`₹${data?.stats?.totalDonationsAmount || 0}`} icon={HeartHandshake} accent="gold" />
        </div>
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-[#0B1D3A]">User Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts?.roleBreakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8DFD0" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#C59B27" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function AdminStudentsPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { role: 'student', search } });
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleActive = async (id) => {
    try {
      const { data } = await api.put(`/admin/users/${id}/toggle-active`);
      showToast(data.message, 'success');
      loadUsers();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Action failed.', 'error');
    }
  };

  return (
    <DashboardLayout title="Student Management">
      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name, email, phone..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E2D9C8] bg-white text-sm"
          />
        </div>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <Table
            data={users}
            columns={[
              { header: 'Full Name', accessor: 'fullName' },
              { header: 'Email', accessor: 'email' },
              { header: 'Phone', accessor: 'phone' },
              {
                header: 'Status',
                render: (u) => <Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>,
              },
              {
                header: 'Action',
                render: (u) => (
                  <Button size="sm" variant={u.isActive ? 'danger' : 'success'} onClick={() => toggleActive(u._id)}>
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminMentorsPage() {
  const { showToast } = useToast();
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMentors = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/mentors');
      setMentors(data.mentors || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMentors();
  }, [loadMentors]);

  const setApproval = async (mentorProfileId, approvalStatus) => {
    try {
      const { data } = await api.put(`/admin/mentors/${mentorProfileId}/approval`, { approvalStatus });
      showToast(data.message, 'success');
      loadMentors();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Approval update failed.', 'error');
    }
  };

  return (
    <DashboardLayout title="Mentor Management">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <Table
          data={mentors}
          columns={[
            {
              header: 'Mentor',
              render: (m) => (
                <div>
                  <p className="font-bold text-[#0B1D3A]">{m.user?.fullName}</p>
                  <p className="text-xs text-slate-500">{m.user?.email}</p>
                </div>
              ),
            },
            {
              header: 'Details',
              render: (m) => (
                <div className="text-xs">
                  <p className="font-semibold">{m.professionalTitle} ({m.company})</p>
                  <p className="text-slate-500">{m.qualifications} • {m.experienceYears} yrs</p>
                </div>
              ),
            },
            {
              header: 'Approval',
              render: (m) => (
                <Badge
                  tone={
                    m.approvalStatus === 'approved'
                      ? 'green'
                      : m.approvalStatus === 'rejected'
                      ? 'red'
                      : 'amber'
                  }
                >
                  {m.approvalStatus}
                </Badge>
              ),
            },
            {
              header: 'Actions',
              render: (m) => (
                <div className="flex gap-2">
                  {m.approvalStatus !== 'approved' && (
                    <Button size="sm" variant="success" onClick={() => setApproval(m._id, 'approved')}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </Button>
                  )}
                  {m.approvalStatus !== 'rejected' && (
                    <Button size="sm" variant="danger" onClick={() => setApproval(m._id, 'rejected')}>
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </DashboardLayout>
  );
}

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [creating, setCreating] = useState(false);

  const createAdmin = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post('/admin/users/create-admin', form);
      showToast(data.message, 'success');
      setForm({ fullName: '', email: '', phone: '', password: '' });
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not create admin.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <DashboardLayout title="Admin Settings">
      <Card className="max-w-lg space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#C59B27]" />
          <h2 className="text-lg font-bold text-[#0B1D3A]">Provision Authorized Administrator</h2>
        </div>
        <p className="text-xs text-slate-600">
          Admin accounts cannot be created via public signup. Only existing administrators may
          provision new admin accounts here.
        </p>
        <form onSubmit={createAdmin} className="space-y-3">
          <Input
            label="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+919876543210"
            required
          />
          <Input
            label="Initial Strong Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <Button type="submit" loading={creating}>Create Admin Account</Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}
