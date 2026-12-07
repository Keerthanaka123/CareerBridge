import React from 'react';

const VARIANTS = {
  primary:
    'bg-navy-900 text-white hover:bg-navy-800 shadow-sm border border-navy-900',
  gold:
    'bg-gradient-to-r from-gold-500 to-gold-400 text-navy-950 font-semibold hover:brightness-105 shadow-gold border border-gold-400',
  outline:
    'bg-transparent text-navy-900 border border-navy-900/25 hover:bg-navy-900/5',
  ivory:
    'bg-ivory-200 text-navy-900 hover:bg-ivory-300 border border-ivory-300',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 border border-rose-600',
  ghost:
    'bg-transparent text-charcoal-700 hover:bg-ivory-200 border border-transparent',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 disabled:opacity-55 disabled:cursor-not-allowed active:scale-[0.99] ${
      VARIANTS[variant] || VARIANTS.primary
    } ${SIZES[size] || SIZES.md} ${className}`}
    {...props}
  >
    {loading && (
      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
    )}
    {children}
  </button>
);

export default Button;
