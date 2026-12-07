import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const AdminPaymentsPage = ({ view = 'payments' }) => {
  const [payments, setPayments] = useState([]);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/payments-donations')
      .then((res) => {
        setPayments(res.data.payments || []);
        setDonations(res.data.donations || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title={view === 'donations' ? 'Donation Management' : 'Payment Management'}
      subtitle="Verified Razorpay transactions, booking payments, and sponsorship donations"
    >
      <Card padding="p-4">
        {loading ? (
          <LoadingSpinner />
        ) : view === 'donations' ? (
          <Table
            columns={[
              { key: 'receiptNumber', label: 'Receipt' },
              { key: 'donorName', label: 'Donor' },
              { key: 'donorEmail', label: 'Email' },
              { key: 'amount', label: 'Amount', render: (d) => `₹${d.amount}` },
              {
                key: 'status',
                label: 'Status',
                render: (d) => <Badge tone={d.status === 'completed' ? 'green' : 'amber'}>{d.status}</Badge>,
              },
              { key: 'createdAt', label: 'Date', render: (d) => new Date(d.createdAt).toLocaleDateString('en-IN') },
            ]}
            data={donations}
            emptyMessage="No donation records found."
          />
        ) : (
          <Table
            columns={[
              { key: 'receiptNumber', label: 'Receipt' },
              { key: 'user', label: 'User', render: (p) => p.user?.fullName || p.customerName || 'Guest' },
              { key: 'purpose', label: 'Purpose' },
              { key: 'totalAmount', label: 'Amount', render: (p) => `₹${p.totalAmount}` },
              { key: 'razorpayPaymentId', label: 'Razorpay Ref', render: (p) => p.razorpayPaymentId || '—' },
              {
                key: 'status',
                label: 'Status',
                render: (p) => (
                  <Badge tone={p.status === 'paid' ? 'green' : p.status === 'created' ? 'amber' : 'red'}>
                    {p.status}
                  </Badge>
                ),
              },
            ]}
            data={payments}
            emptyMessage="No payment records found."
          />
        )}
      </Card>
    </DashboardLayout>
  );
};

export default AdminPaymentsPage;
