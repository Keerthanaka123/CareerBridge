import React from 'react';

const Input = ({
  label,
  error,
  helperText,
  icon: Icon,
  rightElement,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-navy-900 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        )}
        <input
          id={inputId}
          className={`w-full rounded-xl border bg-ivory-50/70 px-3.5 py-2.5 text-sm text-charcoal-800 placeholder:text-charcoal-500/70 focus:outline-none focus:ring-2 transition-all ${
            Icon ? 'pl-10' : ''
          } ${rightElement ? 'pr-10' : ''} ${
            error
              ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
              : 'border-ivory-300 focus:ring-gold-400/30 focus:border-navy-800'
          }`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
      {!error && helperText && <p className="mt-1 text-xs text-charcoal-500">{helperText}</p>}
    </div>
  );
};

export default Input;
