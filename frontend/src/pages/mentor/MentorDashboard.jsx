import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Star, IndianRupee } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/cards/StatCard';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

const MentorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/mentors/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Mentor Dashboard">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const profile = data?.profile;
  const stats = data?.stats || {};
  const bookings = data?.bookings || [];

  return (
    <DashboardLayout
      title={`Mentor Portal — ${user?.fullName}`}
      subtitle="Manage your profile, mentorship services, sessions, and earnings"
    >
      <div className="space-y-6">
        {profile?.approvalStatus === 'pending' && (
          <AlertMessage
            type="warning"
            title="Profile Pending Admin Approval"
            message="Complete your professional details, services, and availability slots in Mentor Profile. Once approved by an administrator, students can discover and book your sessions."
          />
        )}
        {profile?.approvalStatus === 'rejected' && (
          <AlertMessage
            type="error"
            title="Profile Approval Rejected"
            message={profile.approvalRemarks || 'Please update your mentor profile details and contact support.'}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Pending Requests" value={stats.pendingCount || 0} icon={Clock} />
          <StatCard title="Upcoming Sessions" value={stats.upcomingCount || 0} icon={Calendar} accent="gold" />
          <StatCard title="Completed Sessions" value={stats.completedCount || 0} icon={CheckCircle2} />
          <StatCard
            title="Average Rating"
            value={stats.averageRating ? `${stats.averageRating} ★` : 'New'}
            subtitle={`${stats.totalReviews || 0} reviews`}
            icon={Star}
            accent="gold"
          />
          <StatCard
            title="Total Earnings"
            value={`₹${stats.totalEarnings || 0}`}
            icon={IndianRupee}
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy-900">Recent Booking Requests</h2>
              <Button variant="ghost" size="sm" onClick={() => navigate('/mentor/bookings')}>
                Manage All
              </Button>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-charcoal-500 py-6">No bookings received yet.</p>
            ) : (
              <div className="space-y-2.5">
                {bookings.slice(0, 5).map((b) => (
                  <div
                    key={b._id}
                    className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-bold text-navy-900">{b.serviceTitle}</p>
                      <p className="text-xs text-charcoal-500">
                        Student: {b.student?.fullName} · {b.date} ({b.timeSlot})
                      </p>
                    </div>
                    <Badge
                      tone={
                        b.status === 'completed'
                          ? 'green'
                          : b.status === 'confirmed'
                          ? 'navy'
                          : 'amber'
                      }
                    >
                      {b.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-navy-900">Your Active Services</h2>
              <Button variant="gold" size="sm" onClick={() => navigate('/mentor/profile')}>
                Edit Profile & Slots
              </Button>
            </div>
            {(profile?.services || []).length === 0 ? (
              <p className="text-sm text-charcoal-500 py-6">
                No services created yet. Add services like Mock Interviews or Resume Reviews in your profile.
              </p>
            ) : (
              <div className="space-y-2.5">
                {profile.services.map((s) => (
                  <div
                    key={s._id}
                    className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-bold text-navy-900">{s.title}</p>
                      <p className="text-xs text-charcoal-500">
                        {s.category} · {s.durationMinutes} mins
                      </p>
                    </div>
                    <Badge tone="gold">{s.price === 0 ? 'Free' : `₹${s.price}`}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MentorDashboard;
