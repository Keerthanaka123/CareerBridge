import { Loader2, AlertTriangle, Inbox, X } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  disabled,
  ...props
}) {
  const variants = {
    primary: 'bg-[#0B1D3A] text-white hover:bg-[#132C54] shadow-sm',
    gold: 'cb-gold-gradient text-[#0B1D3A] font-semibold hover:opacity-95 shadow-sm',
    outline: 'border border-[#0B1D3A]/25 text-[#0B1D3A] hover:bg-[#0B1D3A]/5 bg-white',
    ghost: 'text-[#0B1D3A] hover:bg-[#F4EFE6]',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ children, className = '', hover = false }) {
  return (
    <div
      className={`cb-card p-5 sm:p-6 ${
        hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const badgeStyles =
    accent === 'gold'
      ? 'bg-[#C59B27]/15 text-[#A67E16]'
      : accent === 'emerald'
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-[#0B1D3A]/10 text-[#0B1D3A]';

  return (
    <Card className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1D3A] font-sans">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`p-3 rounded-xl shrink-0 ${badgeStyles}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </Card>
  );
}

export function Input({ label, error, hint, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-medium text-[#0B1D3A]">{label}</label>}
      <input
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C59B27]/50 focus:border-[#C59B27] transition ${
          error ? 'border-rose-400' : 'border-[#E2D9C8]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-medium text-[#0B1D3A]">{label}</label>}
      <select
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#C59B27]/50 focus:border-[#C59B27] transition ${
          error ? 'border-rose-400' : 'border-[#E2D9C8]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-medium text-[#0B1D3A]">{label}</label>}
      <textarea
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C59B27]/50 focus:border-[#C59B27] transition ${
          error ? 'border-rose-400' : 'border-[#E2D9C8]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
    </div>
  );
}

export function Badge({ children, tone = 'navy', className = '' }) {
  const tones = {
    navy: 'bg-[#0B1D3A]/10 text-[#0B1D3A]',
    gold: 'bg-[#C59B27]/15 text-[#946F0E]',
    green: 'bg-emerald-100 text-emerald-800',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-rose-100 text-rose-800',
    slate: 'bg-slate-100 text-slate-700',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${tones[tone] || tones.navy} ${className}`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ value = 0, label, showPercent = true }) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
          <span>{label}</span>
          {showPercent && <span className="text-[#0B1D3A] font-semibold">{clamped}%</span>}
        </div>
      )}
      <div className="w-full h-2.5 bg-[#F4EFE6] rounded-full overflow-hidden">
        <div
          className="h-full cb-gold-gradient rounded-full transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061226]/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className={`bg-white rounded-2xl border border-[#E8DFD0] shadow-2xl w-full ${maxWidth} my-8`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8DFD0]">
          <h3 className="text-lg font-bold text-[#0B1D3A]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-[#FAF7F2] hover:text-[#0B1D3A]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function Table({ columns = [], data = [], emptyMessage = 'No records found.' }) {
  if (!data.length) {
    return <EmptyState title={emptyMessage} />;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-[#E8DFD0] bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#FAF7F2] text-xs uppercase tracking-wider text-slate-600 border-b border-[#E8DFD0]">
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className="px-4 py-3 font-semibold">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F4EFE6]">
          {data.map((row, rIdx) => (
            <tr key={row._id || rIdx} className="hover:bg-[#FAF7F2]/60 transition">
              {columns.map((col, cIdx) => (
                <td key={cIdx} className="px-4 py-3 text-slate-700 align-top">
                  {col.render ? col.render(row) : row[col.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading CareerBridge...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin text-[#C59B27]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description = '', action = null }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-[#D8CCB8] bg-white/60">
      <div className="p-3 rounded-full bg-[#F4EFE6] text-[#0B1D3A] mb-3">
        <Inbox className="w-6 h-6" />
      </div>
      <h4 className="text-base font-semibold text-[#0B1D3A]">{title}</h4>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-3 p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="font-semibold underline shrink-0">
          Retry
        </button>
      )}
    </div>
  );
}
