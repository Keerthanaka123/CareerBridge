import React from 'react';

const ProgressBar = ({ value = 0, label, showPercent = true, color = 'bg-gold-500' }) => {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs font-medium text-charcoal-700 mb-1.5">
          <span>{label}</span>
          {showPercent && <span className="text-navy-900 font-semibold">{clamped}%</span>}
        </div>
      )}
      <div className="w-full h-2.5 bg-ivory-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
