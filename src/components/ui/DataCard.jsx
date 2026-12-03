import React from 'react';

export default function DataCard({ title, subtitle, action, children, className = '', noPadding = false }) {
  return (
    <section className={`rounded-2xl border-2 border-[#335441] bg-white nb-shadow ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#335441] bg-[#F7E5C1] px-5 py-3.5 rounded-t-[14px]">
          <div>
            {title && <h2 className="font-display text-base font-extrabold text-[#335441]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs font-medium text-[#335441]/70">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}
