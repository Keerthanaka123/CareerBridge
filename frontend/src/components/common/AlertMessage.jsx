import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const STYLES = {
  error: {
    wrap: 'bg-rose-50 border-rose-200 text-rose-800',
    icon: AlertCircle,
  },
  success: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    icon: CheckCircle2,
  },
  warning: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-800',
    icon: AlertTriangle,
  },
  info: {
    wrap: 'bg-navy-900/5 border-navy-900/15 text-navy-900',
    icon: Info,
  },
};

const AlertMessage = ({ type = 'info', title, message, className = '' }) => {
  if (!message) return null;
  const cfg = STYLES[type] || STYLES.info;
  const Icon = cfg.icon;
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${cfg.wrap} ${className}`}>
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <div>
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p className="leading-relaxed">{message}</p>
      </div>
    </div>
  );
};

export default AlertMessage;
