import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Table from '../../components/common/Table';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const AdminNotificationsPage = () => {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({
    title: '',
    message: '',
    targetRole: 'all',
    sendEmailChannel: true,
    sendSmsChannel: false,
    isPromotional: false,
  });
  const [sending, setSending] = useState(false);

  const loadLogs = () => {
    api
      .get('/admin/notifications/logs')
      .then((res) => setLogs(res.data.logs || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleAnnounce = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.post('/admin/notifications/announce', form);
      const s = res.data.summary;
      toast.success(
        `Sent! In-app: ${s.inAppCount}, Email sent/preview: ${s.emailSent}/${s.emailPreview}, SMS sent/preview: ${s.smsSent}/${s.smsPreview}`
      );
      setForm({ ...form, title: '', message: '' });
      loadLogs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dispatch announcement.');
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout
      title="Email, SMS & In-App Notifications"
      subtitle="Broadcast platform announcements (respecting user preferences) and inspect delivery logs"
    >
      <div className="space-y-6">
        <Card className="max-w-2xl">
          <h2 className="text-base font-bold text-navy-900 mb-4">Send Platform Announcement</h2>
          <form onSubmit={handleAnnounce} className="space-y-4">
            <Input
              label="Announcement Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <div>
              <label className="block text-sm font-medium text-navy-900 mb-1">Message</label>
              <textarea
                rows={3}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1">Target Audience</label>
                <select
                  value={form.targetRole}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm"
                >
                  <option value="all">All Active Users</option>
                  <option value="student">Students Only</option>
                  <option value="mentor">Mentors Only</option>
                </select>
              </div>
              <div className="space-y-2 pt-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.sendEmailChannel}
                    onChange={(e) => setForm({ ...form, sendEmailChannel: e.target.checked })}
                  />
                  Send Email (Nodemailer SMTP)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.sendSmsChannel}
                    onChange={(e) => setForm({ ...form, sendSmsChannel: e.target.checked })}
                  />
                  Send SMS (Twilio / MSG91)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isPromotional}
                    onChange={(e) => setForm({ ...form, isPromotional: e.target.checked })}
                  />
                  Promotional (requires user opt-in)
                </label>
              </div>
            </div>

            <Button type="submit" variant="gold" loading={sending}>
              <Send className="w-4 h-4" /> Send Announcement
            </Button>
          </form>
        </Card>

        <Card padding="p-4">
          <h3 className="text-base font-bold text-navy-900 mb-3">Notification Delivery & Dev-Preview Logs</h3>
          <Table
            columns={[
              { key: 'channel', label: 'Channel', render: (n) => <Badge tone="navy">{n.channel}</Badge> },
              { key: 'title', label: 'Title' },
              { key: 'recipientAddress', label: 'Recipient', render: (n) => n.recipientAddress || n.user?.email || 'In-App' },
              {
                key: 'status',
                label: 'Status',
                render: (n) => (
                  <Badge tone={n.status === 'sent' ? 'green' : n.status === 'dev_preview' ? 'amber' : 'slate'}>
                    {n.status}
                  </Badge>
                ),
              },
              { key: 'providerResponse', label: 'Provider Info' },
            ]}
            data={logs}
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminNotificationsPage;
