import React from 'react';

const TONES = {
  navy: 'bg-navy-900/10 text-navy-900 border-navy-900/15',
  gold: 'bg-gold-400/15 text-gold-600 border-gold-400/30',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const Badge = ({ children, tone = 'navy', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
      TONES[tone] || TONES.navy
    } ${className}`}
  >
    {children}
  </span>
);

export default Badge;
