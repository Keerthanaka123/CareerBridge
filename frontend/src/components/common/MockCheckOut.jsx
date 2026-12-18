import { useState, useEffect } from 'react';
import { X, CheckCircle2, Lock, Smartphone, CreditCard, Landmark, Loader2 } from 'lucide-react';

const BANKS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Canara Bank',
];

const METHODS = [
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'netbanking', label: 'Net Banking', icon: Landmark },
];

const fieldClass =
  'w-full px-3 py-2.5 rounded-lg border border-[#E2D9C8] text-sm outline-none focus:border-[#C59B27] focus:ring-2 focus:ring-[#C59B27]/20';

export default function MockCheckout({ open, amount, description, customer, onSuccess, onCancel }) {
  const [method, setMethod] = useState('upi');
  const [upi, setUpi] = useState('');
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [bank, setBank] = useState(BANKS[0]);
  const [stage, setStage] = useState('form'); // form | processing | success
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setStage('form');
      setError('');
      setUpi('');
      setCard({ number: '', name: customer?.name || '', expiry: '', cvv: '' });
    }
  }, [open, customer?.name]);

  if (!open) return null;

  const formatCardNumber = (v) =>
    v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

  const formatExpiry = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  const validate = () => {
    if (method === 'upi' && !/^[\w.\-]{2,}@[\w]{2,}$/.test(upi.trim())) {
      return 'Enter a valid UPI ID (for example name@okbank).';
    }
    if (method === 'card') {
      if (card.number.replace(/\s/g, '').length !== 16) return 'Enter a valid 16-digit card number.';
      if (!card.name.trim()) return 'Enter the name on the card.';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) return 'Enter expiry as MM/YY.';
      if (!/^\d{3}$/.test(card.cvv)) return 'Enter the 3-digit CVV.';
    }
    return '';
  };

  const pay = () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setStage('processing');
    setTimeout(() => {
      setStage('success');
      setTimeout(() => onSuccess && onSuccess(), 1400);
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 flex items-start justify-between" style={{ background: '#0B1D3A' }}>
          <div className="min-w-0">
            <p className="text-white font-bold text-base">CareerBridge</p>
            <p className="text-xs mt-0.5 truncate" style={{ color: '#CBD5E1' }}>
              {description}
            </p>
            <span
              className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded"
              style={{ background: '#DFB94A', color: '#0B1D3A' }}
            >
              TEST MODE
            </span>
          </div>
          <div className="text-right shrink-0 pl-3">
            <p className="text-white font-bold text-xl">₹{Number(amount).toLocaleString('en-IN')}</p>
            {stage === 'form' && (
              <button
                onClick={onCancel}
                className="mt-1 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close payment window"
              >
                <X className="w-5 h-5 inline" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        {stage === 'form' && (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMethod(m.id);
                      setError('');
                    }}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      active
                        ? 'border-[#C59B27] bg-[#FAF7F2] ring-2 ring-[#C59B27]/30'
                        : 'border-[#E2D9C8]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {method === 'upi' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">UPI ID</label>
                <input
                  className={fieldClass}
                  placeholder="yourname@okbank"
                  value={upi}
                  onChange={(e) => setUpi(e.target.value)}
                />
                <p className="text-[11px] text-slate-500">Test mode: any valid-looking UPI ID works.</p>
              </div>
            )}

            {method === 'card' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Card number</label>
                  <input
                    className={fieldClass}
                    placeholder="4111 1111 1111 1111"
                    inputMode="numeric"
                    value={card.number}
                    onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Name on card</label>
                  <input
                    className={fieldClass}
                    value={card.name}
                    onChange={(e) => setCard({ ...card, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600">Expiry</label>
                    <input
                      className={fieldClass}
                      placeholder="MM/YY"
                      inputMode="numeric"
                      value={card.expiry}
                      onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600">CVV</label>
                    <input
                      className={fieldClass}
                      placeholder="123"
                      type="password"
                      inputMode="numeric"
                      value={card.cvv}
                      onChange={(e) =>
                        setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) })
                      }
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Test mode: use card 4111 1111 1111 1111 with any future expiry and any CVV.
                </p>
              </div>
            )}

            {method === 'netbanking' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Choose your bank</label>
                <select className={fieldClass} value={bank} onChange={(e) => setBank(e.target.value)}>
                  {BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

            <button
              type="button"
              onClick={pay}
              className="w-full py-3 rounded-xl font-bold text-sm cursor-pointer"
              style={{ background: '#C59B27', color: '#0B1D3A' }}
            >
              Pay ₹{Number(amount).toLocaleString('en-IN')}
            </button>

            <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1">
              <Lock className="w-3 h-3" /> Simulated test checkout. No real money is charged.
            </p>
          </div>
        )}

        {stage === 'processing' && (
          <div className="p-10 text-center space-y-3">
            <Loader2 className="w-10 h-10 mx-auto animate-spin" style={{ color: '#C59B27' }} />
            <p className="font-bold text-[#0B1D3A]">Processing your payment…</p>
            <p className="text-xs text-slate-500">Please do not close or refresh this window.</p>
          </div>
        )}

        {stage === 'success' && (
          <div className="p-10 text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-500" />
            <p className="font-bold text-[#0B1D3A] text-lg">Payment successful</p>
            <p className="text-xs text-slate-500">
              ₹{Number(amount).toLocaleString('en-IN')} paid. Confirming with CareerBridge…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}