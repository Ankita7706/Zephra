import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'No data available', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#335441]/40 bg-[#F7E5C1] px-6 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display mt-3 text-base font-extrabold text-[#335441]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs font-medium text-[#335441]/70">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
