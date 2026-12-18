import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CreditCard,
  ShieldCheck,
  QrCode,
  HeartHandshake,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Navbar from '../../components/layout/Navbar';
import {
  Card,
  Badge,
  Button,
  Input,
  Textarea,
  Table,
  LoadingSpinner,
} from '../../components/common/UI';
import MockCheckout from '../../components/common/MockCheckout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

function Wrapper({ title, children }) {
  const { user } = useAuth();
  if (user) return <DashboardLayout title={title}>{children}</DashboardLayout>;
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Navbar />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}

export function PaymentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const initialType = searchParams.get('type') || 'premium_pass';
  const initialRef = searchParams.get('ref') || '';

  const [paymentConfig, setPaymentConfig] = useState({ configured: false, mode: 'test' });
  const [payments, setPayments] = useState([]);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedType, setSelectedType] = useState(initialType);
  const [referenceId, setReferenceId] = useState(initialRef);
  const [includeQr, setIncludeQr] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [activeOrder, setActiveOrder] = useState(null);
  const [mockOrder, setMockOrder] = useState(null);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, myRes] = await Promise.all([
        api.get('/payments/config'),
        user ? api.get('/payments/my') : Promise.resolve({ data: { payments: [], donations: [] } }),
      ]);
      setPaymentConfig(cfgRes.data);
      setPayments(myRes.data.payments || []);
      setDonations(myRes.data.donations || []);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const completeMockPayment = async () => {
    const data = mockOrder;
    try {
      const verifyRes = await api.post('/payments/verify', {
        razorpayOrderId: data.order.id,
        razorpayPaymentId: `pay_mock_${Date.now()}`,
        razorpaySignature: 'mock_signature',
      });
      showToast(verifyRes.data.message || 'Payment successful.', 'success');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Payment verification failed.', 'error');
    } finally {
      setMockOrder(null);
      setActiveOrder(null);
      loadData();
    }
  };

  const cancelMockPayment = async () => {
    const data = mockOrder;
    setMockOrder(null);
    try {
      await api.post(`/payments/${data.payment._id}/fail`, {
        status: 'cancelled',
        reason: 'User closed the payment window.',
      });
    } catch {
      // ignore
    }
    showToast('Payment cancelled.', 'info');
    loadData();
  };

  const launchCheckout = async () => {
    if (!acceptedTerms) {
      showToast('Please accept the payment terms before proceeding.', 'error');
      return;
    }
    setProcessing(true);
    try {
      const { data } = await api.post('/payments/create-order', {
        paymentType: selectedType,
        referenceId: referenceId || undefined,
        includeQr,
      });

      setActiveOrder(data);

      // Simulated checkout window (no Razorpay account needed)
      if (data.mock) {
        setMockOrder(data);
        setProcessing(false);
        return;
      }

      // If QR was requested & genuinely available from Razorpay, show QR panel; otherwise open Razorpay Checkout
      if (includeQr && data.qr?.qrAvailable) {
        showToast('Razorpay UPI QR generated. Scan to pay and check status.', 'info');
        setProcessing(false);
        return;
      }

      if (!window.Razorpay) {
        showToast('Razorpay Checkout script failed to load. Check internet connection.', 'error');
        setProcessing(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'CareerBridge',
        description: data.payment.description,
        order_id: data.order.id,
        prefill: {
          name: user?.fullName || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#0B1D3A' },
        handler: async function (response) {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            showToast(verifyRes.data.message || 'Payment verified!', 'success');
            setActiveOrder(null);
            loadData();
          } catch (err) {
            showToast(err?.response?.data?.message || 'Verification failed.', 'error');
          }
        },
        modal: {
          ondismiss: async function () {
            await api.post(`/payments/${data.payment._id}/fail`, {
              status: 'cancelled',
              reason: 'User closed Razorpay Checkout modal.',
            });
            showToast('Payment cancelled.', 'info');
            loadData();
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async function (resp) {
        await api.post(`/payments/${data.payment._id}/fail`, {
          status: 'failed',
          reason: resp.error?.description || 'Payment failed at Razorpay.',
        });
        showToast(resp.error?.description || 'Payment failed.', 'error');
        loadData();
      });
      rzp.open();
    } catch (err) {
      showToast(
        err?.response?.data?.message || 'Unable to initiate payment order.',
        'error'
      );
    } finally {
      setProcessing(false);
    }
  };

  const pollQrStatus = async () => {
    if (!activeOrder?.payment?._id) return;
    try {
      const { data } = await api.get(`/payments/qr/${activeOrder.payment._id}/status`);
      showToast(`QR Payment Status: ${data.status.toUpperCase()}`, data.status === 'paid' ? 'success' : 'info');
      if (data.status === 'paid') {
        setActiveOrder(null);
        loadData();
      }
    } catch (err) {
      showToast(err?.response?.data?.message || 'Could not fetch QR status.', 'error');
    }
  };

  return (
    <Wrapper title="Payments & Donations">
      <MockCheckout
        open={Boolean(mockOrder)}
        amount={mockOrder ? mockOrder.order.amount / 100 : 0}
        description={mockOrder?.payment?.description || ''}
        customer={{ name: user?.fullName }}
        onSuccess={completeMockPayment}
        onCancel={cancelMockPayment}
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          {!paymentConfig.configured && (
            <div className="p-4 rounded-2xl border border-amber-300 bg-amber-50 flex items-start gap-3 text-sm text-amber-900">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-bold">Payment Gateway Not Yet Configured</p>
                <p className="mt-0.5">
                  Add <code className="font-mono">RAZORPAY_KEY_ID</code> and{' '}
                  <code className="font-mono">RAZORPAY_KEY_SECRET</code> to{' '}
                  <code className="font-mono">backend/.env</code>, or set{' '}
                  <code className="font-mono">MOCK_PAYMENTS=true</code> for a simulated checkout.
                </p>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <Badge tone="gold">Test Mode</Badge>
                  <h2 className="text-xl font-bold text-[#0B1D3A] mt-2">Secure Checkout</h2>
                </div>
                <ShieldCheck className="w-7 h-7 text-[#C59B27]" />
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold text-[#0B1D3A]">Payment Item</label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedType('premium_pass');
                      setReferenceId('');
                    }}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                      selectedType === 'premium_pass'
                        ? 'border-[#C59B27] bg-[#FAF7F2] ring-2 ring-[#C59B27]/30'
                        : 'border-[#E2D9C8]'
                    }`}
                  >
                    <p className="font-bold text-sm text-[#0B1D3A]">All-Access Premium Pass</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Unlocks all premium modules & full-length placement tests • ₹499
                    </p>
                  </button>
                  {initialRef && (
                    <div className="p-3.5 rounded-xl border border-[#C59B27] bg-[#FAF7F2]">
                      <p className="font-bold text-sm text-[#0B1D3A]">Selected Item Checkout</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Type: {selectedType.replace('_', ' ')} • Ref: {referenceId.slice(-6)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {!paymentConfig.mock && (
                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeQr}
                    onChange={(e) => setIncludeQr(e.target.checked)}
                  />
                  <QrCode className="w-4 h-4 text-[#0B1D3A]" />
                  <span>Request UPI QR flow (when enabled on merchant account)</span>
                </label>
              )}

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I confirm the selected service/access details. Payments are verified server-side
                  before granting access. No card/CVV data is stored on CareerBridge.
                </span>
              </label>

              <Button
                variant="gold"
                size="lg"
                className="w-full"
                loading={processing}
                onClick={launchCheckout}
              >
                <CreditCard className="w-4 h-4" /> Proceed to Pay
              </Button>

              {activeOrder?.qr && !activeOrder.qr.qrAvailable && includeQr && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>QR Flow Notice:</strong> {activeOrder.qr.message}
                </div>
              )}

              {activeOrder?.qr?.qrAvailable && (
                <div className="p-4 rounded-xl border border-[#C59B27] bg-[#FAF7F2] text-center space-y-3">
                  <p className="text-sm font-bold text-[#0B1D3A]">
                    UPI QR — ₹{activeOrder.payment.totalAmount}
                  </p>
                  <p className="text-xs text-slate-500">Ref: {activeOrder.payment.receiptNumber}</p>
                  <img
                    src={activeOrder.qr.qrImageUrl}
                    alt="UPI QR"
                    className="w-48 h-48 mx-auto rounded-lg border bg-white p-2"
                  />
                  <Button size="sm" variant="primary" onClick={pollQrStatus}>
                    <RefreshCw className="w-3.5 h-3.5" /> Check Payment Status
                  </Button>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-[#C59B27]" />
                <h3 className="text-lg font-bold text-[#0B1D3A]">Sponsor Student Sessions</h3>
              </div>
              <p className="text-sm text-slate-600">
                Help fellow students access mock interviews and career guidance sessions through
                transparent sponsorship contributions.
              </p>
              <DonationForm onSuccess={loadData} />
            </Card>
          </div>

          <Card className="space-y-4">
            <h3 className="text-lg font-bold text-[#0B1D3A]">My Transaction & Donation History</h3>
            <Table
              emptyMessage="No transactions recorded yet."
              data={payments}
              columns={[
                { header: 'Receipt', accessor: 'receiptNumber' },
                { header: 'Description', accessor: 'description' },
                { header: 'Amount', render: (r) => `₹${r.totalAmount}` },
                {
                  header: 'Status',
                  render: (r) => (
                    <Badge tone={r.status === 'paid' ? 'green' : r.status === 'failed' ? 'red' : 'amber'}>
                      {r.status}
                    </Badge>
                  ),
                },
                { header: 'Date', render: (r) => new Date(r.createdAt).toLocaleDateString('en-IN') },
              ]}
            />
            {donations.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Donations Recorded: {donations.length}
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </Wrapper>
  );
}

function DonationForm({ onSuccess }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    donorName: user?.fullName || '',
    donorEmail: user?.email || '',
    purpose: 'Sponsor Student Mock Interview & Learning Access',
    amount: 250,
    message: '',
    isAnonymous: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [mockData, setMockData] = useState(null);

  const completeMockDonation = async () => {
    const data = mockData;
    try {
      await api.post('/payments/verify', {
        razorpayOrderId: data.order.id,
        razorpayPaymentId: `pay_mock_${Date.now()}`,
        razorpaySignature: 'mock_signature',
      });
      showToast(`Thank you! Receipt Ref: ${data.donation.receiptReference}`, 'success');
      if (onSuccess) onSuccess();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Donation could not be confirmed.', 'error');
    } finally {
      setMockData(null);
    }
  };

  const cancelMockDonation = async () => {
    const data = mockData;
    setMockData(null);
    try {
      await api.post(`/payments/${data.payment._id}/fail`, {
        status: 'cancelled',
        reason: 'User closed the payment window.',
      });
    } catch {
      // ignore
    }
    showToast('Donation cancelled.', 'info');
  };

  const donate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/donations/create-order', form);

      // Simulated checkout window (no Razorpay account needed)
      if (data.mock) {
        setMockData(data);
        return;
      }

      if (!window.Razorpay) {
        showToast('Payment checkout unavailable.', 'error');
        return;
      }
      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.order.amount,
        currency: 'INR',
        name: 'CareerBridge Sponsorship',
        description: form.purpose,
        order_id: data.order.id,
        handler: async (resp) => {
          await api.post('/payments/verify', {
            razorpayOrderId: resp.razorpay_order_id,
            razorpayPaymentId: resp.razorpay_payment_id,
            razorpaySignature: resp.razorpay_signature,
          });
          showToast(`Thank you! Receipt Ref: ${data.donation.receiptReference}`, 'success');
          if (onSuccess) onSuccess();
        },
      });
      rzp.open();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Unable to create donation order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <MockCheckout
        open={Boolean(mockData)}
        amount={mockData ? mockData.order.amount / 100 : 0}
        description={mockData?.payment?.description || ''}
        customer={{ name: form.donorName }}
        onSuccess={completeMockDonation}
        onCancel={cancelMockDonation}
      />
      <form onSubmit={donate} className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {[100, 250, 500, 1000].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setForm({ ...form, amount: amt })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                Number(form.amount) === amt
                  ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]'
                  : 'bg-white border-[#E2D9C8] text-[#0B1D3A]'
              }`}
            >
              ₹{amt}
            </button>
          ))}
        </div>
        <Input
          label="Custom Amount (₹)"
          type="number"
          min="10"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
          required
        />
        <Input
          label="Your Name"
          value={form.donorName}
          onChange={(e) => setForm({ ...form, donorName: e.target.value })}
          required
        />
        <Input
          label="Email for Receipt"
          type="email"
          value={form.donorEmail}
          onChange={(e) => setForm({ ...form, donorEmail: e.target.value })}
          required
        />
        <Textarea
          label="Encouragement Note (Optional)"
          rows={2}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
        <p className="text-[11px] text-slate-500">
          Disclaimer: Contributions support student educational sessions on CareerBridge and do not
          claim tax-exempt charitable status.
        </p>
        <Button type="submit" variant="primary" className="w-full" loading={submitting}>
          Contribute ₹{form.amount}
        </Button>
      </form>
    </>
  );
}

export function PublicDonatePage() {
  const [ledger, setLedger] = useState({ donations: [], totalRaised: 0, totalSupporters: 0 });

  const loadLedger = () => {
    api.get('/donations/public').then(({ data }) => setLedger(data)).catch(() => {});
  };

  useEffect(() => {
    loadLedger();
  }, []);

  return (
    <Wrapper title="Sponsor Student Sessions">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6 space-y-4">
          <Badge tone="gold">Student Sponsorship</Badge>
          <h2 className="text-2xl font-bold text-[#0B1D3A]">Support Student Career Preparation</h2>
          <p className="text-sm text-slate-600">
            Every contribution sponsors mock interviews, resume reviews, and premium test access
            for students preparing for campus placements.
          </p>
          <DonationForm onSuccess={loadLedger} />
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <h3 className="text-lg font-bold text-[#0B1D3A]">Transparent Sponsorship Ledger</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0]">
              <p className="text-xs text-slate-500">Total Sponsored</p>
              <p className="text-xl font-bold text-[#0B1D3A]">₹{ledger.totalRaised}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFD0]">
              <p className="text-xs text-slate-500">Supporters</p>
              <p className="text-xl font-bold text-[#0B1D3A]">{ledger.totalSupporters}</p>
            </div>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {ledger.donations.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Verified sponsorships will appear here once completed.
              </p>
            ) : (
              ledger.donations.map((d) => (
                <div key={d._id} className="p-3 rounded-xl border border-[#E8DFD0] text-xs">
                  <div className="flex justify-between font-bold text-[#0B1D3A]">
                    <span>{d.donorName}</span>
                    <span className="text-[#946F0E]">₹{d.amount}</span>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {d.purpose} • Ref: {d.receiptReference}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </Wrapper>
  );
}