import React, { useEffect, useState } from 'react';
import { HeartHandshake, CheckCircle2, QrCode, ShieldCheck, Printer } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import AlertMessage from '../../components/common/AlertMessage';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const SUGGESTED_AMOUNTS = [100, 250, 500, 1000, 2500];

const DonationsPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [amount, setAmount] = useState(500);
  const [donorName, setDonorName] = useState(user?.fullName || '');
  const [donorEmail, setDonorEmail] = useState(user?.email || '');
  const [donorPhone, setDonorPhone] = useState(user?.phone || '');
  const [message, setMessage] = useState('');
  const [summary, setSummary] = useState({ totalRaised: 0, totalDonations: 0, recentDonations: [] });
  const [paymentConfig, setPaymentConfig] = useState({ razorpayConfigured: false });
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [qrInfo, setQrInfo] = useState(null);

  const loadSummary = () => {
    api
      .get('/payments/donations/summary')
      .then((res) => setSummary(res.data))
      .catch(() => {});
  };

  useEffect(() => {
    loadSummary();
    api
      .get('/payments/config')
      .then((res) => setPaymentConfig(res.data))
      .catch(() => {});
  }, []);

  const handleDonate = async (e) => {
    e.preventDefault();
    if (!donorName.trim() || !donorEmail.trim() || Number(amount) < 10) {
      toast.error('Please enter your name, email, and a donation amount of at least ₹10.');
      return;
    }

    setLoading(true);
    setQrInfo(null);
    try {
      const orderRes = await api.post('/payments/create-order', {
        purpose: 'donation',
        customAmount: Number(amount),
        donorName: donorName.trim(),
        donorEmail: donorEmail.trim(),
        donorPhone: donorPhone.trim(),
        donationMessage: message.trim(),
        idempotencyKey: `don-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });

      const { keyId, order, payment, donation } = orderRes.data;

      if (!window.Razorpay) {
        toast.error('Razorpay Checkout script failed to load. Please check your internet connection.');
        setLoading(false);
        return;
      }

      const options = {
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'CareerBridge',
        description: 'Sponsor Student Career & Learning Sessions',
        order_id: order.id,
        prefill: {
          name: donorName,
          email: donorEmail,
          contact: donorPhone,
        },
        theme: { color: '#0B1D3A' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', response);
            toast.success('Donation verified and recorded! Thank you for supporting students.');
            setReceipt({
              receiptNumber: verifyRes.data.payment.receiptNumber,
              razorpayPaymentId: verifyRes.data.payment.razorpayPaymentId,
              amount: verifyRes.data.payment.totalAmount,
              donorName,
              donorEmail,
              date: new Date().toLocaleString('en-IN'),
              donationId: donation?._id,
            });
            loadSummary();
          } catch (err) {
            toast.error(err.response?.data?.message || 'Payment verification failed.');
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/cancel', {
              paymentId: payment._id,
              status: 'cancelled',
              reason: 'User closed Razorpay Checkout',
            });
            toast.info('Donation checkout was cancelled.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        await api.post('/payments/cancel', {
          paymentId: payment._id,
          status: 'failed',
          reason: resp.error?.description || 'Payment failed',
        });
        toast.error(resp.error?.description || 'Donation payment failed.');
      });
      rzp.open();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to initiate donation payment.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckQr = async () => {
    setQrInfo({
      supported: false,
      message:
        'Dynamic UPI QR generation requires an active Razorpay order with QR Codes API enabled. Please use the "Proceed to Razorpay Checkout" button to pay securely via UPI, Cards, or Netbanking.',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100">
      <PublicNavbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <Badge tone="gold">Sponsor Student Growth</Badge>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-3">
            Support Student Learning & Career Sessions
          </h1>
          <p className="text-charcoal-600 mt-2">
            Contributions sponsor mock interviews, resume reviews, and premium assessment access for deserving students.
          </p>
        </div>

        {!paymentConfig.razorpayConfigured && (
          <AlertMessage
            type="warning"
            title="Razorpay Test Mode Setup Required"
            message="RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not yet configured in backend/.env. Add Razorpay Test Mode keys to enable live test transactions."
          />
        )}

        {receipt && (
          <Card className="border-2 border-emerald-500 bg-emerald-50/40">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-lg font-bold text-navy-900">Donation Receipt Confirmed</h3>
                  <p className="text-sm text-charcoal-700 mt-1">
                    Receipt No: <strong>{receipt.receiptNumber}</strong> · Payment Ref:{' '}
                    <strong>{receipt.razorpayPaymentId}</strong>
                  </p>
                  <p className="text-sm text-charcoal-700">
                    Donor: {receipt.donorName} ({receipt.donorEmail}) · Amount: <strong>₹{receipt.amount}</strong>
                  </p>
                  <p className="text-xs text-charcoal-500 mt-1">
                    Date: {receipt.date} · Note: This is an acknowledgment receipt for platform sponsorship (not a tax-deductible certificate).
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="w-4 h-4" /> Print Receipt
              </Button>
            </div>
          </Card>
        )}

        <div className="grid lg:grid-cols-12 gap-8">
          <Card className="lg:col-span-7">
            <div className="flex items-center gap-2.5 mb-5">
              <HeartHandshake className="w-6 h-6 text-gold-500" />
              <h2 className="text-xl font-bold text-navy-900">Make a Contribution</h2>
            </div>

            <form onSubmit={handleDonate} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-navy-900 mb-2">
                  Select Suggested Amount (INR)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {SUGGESTED_AMOUNTS.map((amt) => (
                    <button
                      type="button"
                      key={amt}
                      onClick={() => setAmount(amt)}
                      className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                        Number(amount) === amt
                          ? 'bg-navy-900 text-gold-400 border-navy-900 shadow-sm'
                          : 'bg-ivory-50 text-navy-900 border-ivory-300 hover:border-gold-400'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Or Enter Custom Amount (₹)"
                type="number"
                min={10}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="Your full name"
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <Input
                label="Phone Number (Optional)"
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
                placeholder="+91 9876501234"
              />

              <div>
                <label className="block text-sm font-medium text-navy-900 mb-1.5">
                  Encouragement Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Wishing students the best for their placements!"
                  className="w-full rounded-xl border border-ivory-300 bg-ivory-50/70 px-3.5 py-2.5 text-sm focus:outline-none focus:border-navy-800"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-ivory-100 border border-ivory-300 text-xs text-charcoal-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-navy-900 shrink-0 mt-0.5" />
                <span>
                  Payments are processed securely via Razorpay Test Mode with server-side signature verification. CareerBridge does not claim charitable tax-exemption status.
                </span>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" variant="gold" size="lg" loading={loading} className="flex-1">
                  Proceed to Razorpay Checkout (₹{amount || 0})
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={handleCheckQr}>
                  <QrCode className="w-4 h-4" /> UPI QR Info
                </Button>
              </div>

              {qrInfo && <AlertMessage type="info" message={qrInfo.message} />}
            </form>
          </Card>

          <div className="lg:col-span-5 space-y-6">
            <Card className="navy-gradient text-white">
              <p className="text-xs uppercase tracking-wider text-gold-300 font-semibold">
                Transparent Impact Tracker
              </p>
              <p className="text-3xl font-bold mt-2">₹{summary.totalRaised.toLocaleString('en-IN')}</p>
              <p className="text-sm text-ivory-200 mt-1">
                Verified across {summary.totalDonations} completed contribution(s)
              </p>
            </Card>

            <Card>
              <h3 className="text-base font-bold text-navy-900 mb-4">Recent Verified Contributions</h3>
              {summary.recentDonations.length === 0 ? (
                <p className="text-sm text-charcoal-500">
                  No completed donations recorded yet. Be the first to sponsor a student session!
                </p>
              ) : (
                <div className="space-y-3">
                  {summary.recentDonations.map((d) => (
                    <div
                      key={d._id}
                      className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy-900 truncate">{d.donorName}</p>
                        {d.message && <p className="text-xs text-charcoal-500 truncate">{d.message}</p>}
                        <p className="text-[11px] text-charcoal-500">{d.receiptNumber}</p>
                      </div>
                      <Badge tone="gold">₹{d.amount}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default DonationsPage;
