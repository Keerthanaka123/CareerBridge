import React from 'react';
import Card from '../common/Card';

const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'navy' }) => (
  <Card hover padding="p-5" className="flex items-start justify-between gap-4">
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-500">{title}</p>
      <p className="text-2xl sm:text-3xl font-bold text-navy-900 mt-1.5">{value}</p>
      {subtitle && <p className="text-xs text-charcoal-500 mt-1">{subtitle}</p>}
    </div>
    {Icon && (
      <div
        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
          accent === 'gold'
            ? 'gold-gradient text-navy-950 shadow-gold'
            : 'bg-navy-900 text-gold-400'
        }`}
      >
        <Icon className="w-5 h-5" />
      </div>
    )}
  </Card>
);

export default StatCard;
