import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, HeartHandshake, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Table from '../../components/common/Table';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../services/api';

const PaymentsPage = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/payments/my')
      .then((res) => {
        setPayments(res.data.payments || []);
        setDonations(res.data.donations || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Payments & Donations"
      subtitle="View your transaction receipts or contribute to sponsor student sessions"
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <Card className="navy-gradient text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <HeartHandshake className="w-8 h-8 text-gold-400" />
              <div>
                <h2 className="text-lg font-bold">Sponsor a Student Session</h2>
                <p className="text-xs text-ivory-200">
                  Contribute towards CareerBridge scholarships and mentorship sessions via Razorpay.
                </p>
              </div>
            </div>
            <Button variant="gold" onClick={() => navigate('/donations')}>
              Open Donation Page <ArrowRight className="w-4 h-4" />
            </Button>
          </Card>

          <Card>
            <h3 className="text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-gold-600" /> Payment History
            </h3>
            <Table
              columns={[
                { key: 'receiptNumber', label: 'Receipt' },
                { key: 'description', label: 'Description' },
                {
                  key: 'totalAmount',
                  label: 'Amount',
                  render: (r) => <span className="font-bold">₹{r.totalAmount}</span>,
                },
                {
                  key: 'status',
                  label: 'Status',
                  render: (r) => (
                    <Badge
                      tone={r.status === 'paid' ? 'green' : r.status === 'created' ? 'amber' : 'red'}
                    >
                      {r.status}
                    </Badge>
                  ),
                },
                {
                  key: 'createdAt',
                  label: 'Date',
                  render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN'),
                },
              ]}
              data={payments}
              emptyMessage="You have no payment transactions yet."
            />
          </Card>

          {donations.length > 0 && (
            <Card>
              <h3 className="text-base font-bold text-navy-900 mb-4">My Donations</h3>
              <Table
                columns={[
                  { key: 'receiptNumber', label: 'Receipt' },
                  { key: 'purpose', label: 'Purpose' },
                  { key: 'amount', label: 'Amount', render: (r) => `₹${r.amount}` },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (r) => <Badge tone={r.status === 'completed' ? 'green' : 'amber'}>{r.status}</Badge>,
                  },
                ]}
                data={donations}
              />
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default PaymentsPage;
