import React from 'react';

const LoadingSpinner = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-14 gap-3 text-charcoal-500">
    <div className="w-9 h-9 border-4 border-navy-900/15 border-t-gold-500 rounded-full animate-spin" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export default LoadingSpinner;
