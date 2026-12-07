import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({ icon: Icon = Inbox, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white rounded-2xl border border-dashed border-ivory-300">
    <div className="w-12 h-12 rounded-2xl bg-ivory-200 text-navy-900 flex items-center justify-center mb-3">
      <Icon className="w-6 h-6" />
    </div>
    <h4 className="text-base font-bold text-navy-900">{title}</h4>
    {description && <p className="text-sm text-charcoal-500 mt-1 max-w-md">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
