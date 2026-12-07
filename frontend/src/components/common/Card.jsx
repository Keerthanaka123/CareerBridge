import React from 'react';

const Card = ({ children, className = '', hover = false, padding = 'p-6', ...props }) => (
  <div
    className={`bg-white rounded-2xl border border-ivory-300/80 shadow-premium ${
      hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-gold-400/50' : ''
    } ${padding} ${className}`}
    {...props}
  >
    {children}
  </div>
);

export default Card;
