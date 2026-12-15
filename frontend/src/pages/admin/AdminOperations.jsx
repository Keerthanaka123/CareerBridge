import { useState, useEffect, useCallback } from 'react';
import { Bell, Send } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  Table,
  LoadingSpinner,
} from '../../components/common/UI';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/bookings').then(({ data }) => setBookings(data.bookings || [])).finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Booking Management">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <Table
          data={bookings}
          columns={[
            { header: 'Service', accessor: 'serviceTitle' },
            { header: 'Student', render: (b) => b.student?.fullName },
            { header: 'Mentor', render: (b) => b.mentor?.fullName },
            { header: 'Schedule', render: (b) => `${b.date} ${b.startTime}` },
            { header: 'Status', render: (b) => <Badge tone="navy">{b.status}</Badge> },
            { header: 'Payment', render: (b) => `₹${b.price} (${b.paymentStatus})` },
          ]}
        />
      )}
    </DashboardLayout>
  );
}

export function AdminPaymentsDonationsPage({ mode }) {
  const [data, setData] = useState({ payments: [], donations: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/payments').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title={mode === 'donations' ? 'Donation Management' : 'Payment Management'}>
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={mode === 'donations' ? 'Donation Management' : 'Payment Management'}>
      {mode === 'donations' ? (
        <Table
          data={data.donations}
          columns={[
            { header: 'Receipt Ref', accessor: 'receiptReference' },
            { header: 'Donor', render: (d) => `${d.donorName} (${d.donorEmail})` },
            { header: 'Purpose', accessor: 'purpose' },
            { header: 'Amount', render: (d) => `₹${d.amount}` },
            {
              header: 'Status',
              render: (d) => <Badge tone={d.status === 'completed' ? 'green' : 'amber'}>{d.status}</Badge>,
            },
          ]}
        />
      ) : (
        <Table
          data={data.payments}
          columns={[
            { header: 'Receipt', accessor: 'receiptNumber' },
            { header: 'User', render: (p) => p.user?.fullName || 'Guest Donor' },
            { header: 'Type', accessor: 'paymentType' },
            { header: 'Amount', render: (p) => `₹${p.totalAmount}` },
            {
              header: 'Status',
              render: (p) => (
                <Badge tone={p.status === 'paid' ? 'green' : p.status === 'failed' ? 'red' : 'amber'}>
                  {p.status}
                </Badge>
              ),
            },
            { header: 'Razorpay Payment ID', render: (p) => p.razorpayPaymentId || '—' },
          ]}
        />
      )}
    </DashboardLayout>
  );
}

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/reviews');
      setReviews(data.reviews || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (id, moderationStatus) => {
    await api.put(`/admin/reviews/${id}/moderate`, { moderationStatus });
    showToast(`Review marked as ${moderationStatus}.`, 'success');
    load();
  };

  return (
    <DashboardLayout title="Reviews & Feedback Moderation">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <Table
          data={reviews}
          columns={[
            { header: 'Student', render: (r) => r.student?.fullName },
            { header: 'Mentor', render: (r) => r.mentor?.fullName },
            { header: 'Rating', render: (r) => `★ ${r.rating}/5` },
            { header: 'Comment', render: (r) => <span className="text-xs">{r.comment}</span> },
            {
              header: 'Status',
              render: (r) => (
                <Badge tone={r.moderationStatus === 'approved' ? 'green' : 'red'}>
                  {r.moderationStatus}
                </Badge>
              ),
            },
            {
              header: 'Moderate',
              render: (r) => (
                <div className="flex gap-2">
                  <Button size="sm" variant="success" onClick={() => moderate(r._id, 'approved')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => moderate(r._id, 'hidden')}>
                    Hide
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
    </DashboardLayout>
  );
}

export function AdminNotificationsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({
    targetRole: 'all',
    subject: '',
    message: '',
    sendEmail: true,
    sendSms: false,
  });
  const [sending, setSending] = useState(false);

  const loadLogs = async () => {
    const { data } = await api.get('/admin/notifications/logs');
    setLogs(data.logs || []);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const announce = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/admin/notifications/announce', form);
      showToast(data.message, 'success');
      setForm({ ...form, subject: '', message: '' });
      loadLogs();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Announcement failed.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout title="Notifications & Announcements">
      <div className="space-y-6">
        <Card className="max-w-2xl space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#C59B27]" />
            <h2 className="text-lg font-bold text-[#0B1D3A]">Send Platform Announcement</h2>
          </div>
          <form onSubmit={announce} className="space-y-3">
            <Select
              label="Target Audience"
              value={form.targetRole}
              onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
            >
              <option value="all">All Active Users</option>
              <option value="student">Students Only</option>
              <option value="mentor">Mentors Only</option>
            </Select>
            <Input
              label="Subject"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />
            <Textarea
              label="Announcement Message"
              rows={3}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.sendEmail}
                  onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })}
                />
                Send Email (Nodemailer SMTP)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.sendSms}
                  onChange={(e) => setForm({ ...form, sendSms: e.target.checked })}
                />
                Send SMS (Twilio / MSG91)
              </label>
            </div>
            <Button type="submit" variant="gold" loading={sending}>
              <Send className="w-4 h-4" /> Dispatch Announcement
            </Button>
          </form>
        </Card>

        <Table
          data={logs}
          columns={[
            { header: 'Channel', render: (l) => <Badge tone="navy">{l.channel}</Badge> },
            { header: 'Event', accessor: 'eventType' },
            { header: 'Recipient', render: (l) => l.user?.email || l.recipientContact || '—' },
            {
              header: 'Delivery Status',
              render: (l) => (
                <Badge tone={l.status === 'sent' ? 'green' : l.status === 'failed' ? 'red' : 'amber'}>
                  {l.status}
                </Badge>
              ),
            },
            { header: 'Provider Note', render: (l) => <span className="text-xs">{l.providerResponse || l.subject}</span> },
          ]}
        />
      </div>
    </DashboardLayout>
  );
}
