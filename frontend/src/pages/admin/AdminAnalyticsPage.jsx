import React, { useEffect, useState } from 'react';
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
import StatCard from '../../components/cards/StatCard';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const AdminAnalyticsPage = () => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setReports(res.data.reports))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Reports & Analytics">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const r = reports || {};

  return (
    <DashboardLayout
      title="Reports & Platform Analytics"
      subtitle="Live database metrics on module popularity, test participation, bookings, and revenue"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Test Participations" value={r.testParticipationCount || 0} />
          <StatCard title="Avg Student Accuracy" value={`${r.avgStudentTestAccuracy || 0}%`} accent="gold" />
          <StatCard title="Payment Revenue" value={`₹${r.totalPaymentRevenue || 0}`} />
          <StatCard title="Total Donations" value={`₹${r.totalDonationAmount || 0}`} accent="gold" />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <h2 className="text-base font-bold text-navy-900 mb-4">Popular Learning Modules</h2>
            {(r.popularModules || []).length === 0 ? (
              <p className="text-sm text-charcoal-500 py-10 text-center">No module activity yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={r.popularModules}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DCCB" />
                    <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="learners" fill="#0B1D3A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-base font-bold text-navy-900 mb-4">Booking Status Breakdown</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r.bookingStatusCounts || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DCCB" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#C59B43" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminAnalyticsPage;
