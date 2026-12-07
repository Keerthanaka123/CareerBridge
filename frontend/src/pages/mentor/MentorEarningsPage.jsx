import React, { useEffect, useState } from 'react';
import { IndianRupee } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/cards/StatCard';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const MentorEarningsPage = () => {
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
      <DashboardLayout title="Earnings">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const completedPaid = (data?.bookings || []).filter(
    (b) => b.status === 'completed' && b.paymentStatus === 'paid'
  );

  return (
    <DashboardLayout title="Mentor Earnings" subtitle="Track earnings from completed paid mentorship sessions">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 gap-4 max-w-2xl">
          <StatCard
            title="Total Verified Earnings"
            value={`₹${data?.stats?.totalEarnings || 0}`}
            icon={IndianRupee}
            accent="gold"
          />
          <StatCard
            title="Paid Completed Sessions"
            value={completedPaid.length}
            icon={IndianRupee}
          />
        </div>

        <Card>
          <h2 className="text-base font-bold text-navy-900 mb-4">Session Payout Breakdown</h2>
          <Table
            columns={[
              { key: 'serviceTitle', label: 'Service' },
              { key: 'student', label: 'Student', render: (r) => r.student?.fullName },
              { key: 'date', label: 'Date' },
              { key: 'price', label: 'Amount', render: (r) => `₹${r.price}` },
              {
                key: 'paymentStatus',
                label: 'Payment',
                render: (r) => <Badge tone="green">{r.paymentStatus}</Badge>,
              },
            ]}
            data={completedPaid}
            emptyMessage="No completed paid sessions yet."
          />
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MentorEarningsPage;
