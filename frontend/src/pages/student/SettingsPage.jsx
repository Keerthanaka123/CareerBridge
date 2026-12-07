import React, { useState } from 'react';
import { Bell, Lock } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [prefs, setPrefs] = useState({
    emailNotifications: user?.notificationPreferences?.emailNotifications ?? true,
    smsNotifications: user?.notificationPreferences?.smsNotifications ?? true,
    promotionalConsent: user?.notificationPreferences?.promotionalConsent ?? false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const savePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await api.put('/auth/notification-preferences', prefs);
      updateUser({ ...user, notificationPreferences: res.data.notificationPreferences });
      toast.success('Notification preferences saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.put('/auth/change-password', passwords);
      toast.success('Password changed successfully.');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to change password.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <DashboardLayout title="Settings" subtitle="Manage notification preferences and account security">
      <div className="grid lg:grid-cols-2 gap-6 max-w-4xl">
        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-gold-600" /> Notification Preferences
          </h2>
          <form onSubmit={savePreferences} className="space-y-4 text-sm">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.emailNotifications}
                onChange={(e) => setPrefs({ ...prefs, emailNotifications: e.target.checked })}
                className="mt-1 rounded"
              />
              <span>
                <strong>Email Notifications</strong>
                <span className="block text-xs text-charcoal-500">
                  Booking confirmations, payment receipts, and account updates.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.smsNotifications}
                onChange={(e) => setPrefs({ ...prefs, smsNotifications: e.target.checked })}
                className="mt-1 rounded"
              />
              <span>
                <strong>SMS Alerts</strong>
                <span className="block text-xs text-charcoal-500">
                  Upcoming session reminders and payment confirmations.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.promotionalConsent}
                onChange={(e) => setPrefs({ ...prefs, promotionalConsent: e.target.checked })}
                className="mt-1 rounded"
              />
              <span>
                <strong>Promotional & Announcement Consent</strong>
                <span className="block text-xs text-charcoal-500">
                  Opt in to receive optional CareerBridge workshops and feature announcements.
                </span>
              </span>
            </label>

            <Button type="submit" variant="primary" loading={savingPrefs}>
              Save Preferences
            </Button>
          </form>
        </Card>

        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <Lock className="w-5 h-5 text-navy-900" /> Change Password
          </h2>
          <form onSubmit={changePassword} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              required
            />
            <Input
              label="New Password (8+ chars)"
              type="password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              required
            />
            <Button type="submit" variant="gold" loading={savingPwd}>
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
