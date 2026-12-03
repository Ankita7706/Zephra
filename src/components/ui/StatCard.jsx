import React from 'react';
import StatusBadge from './StatusBadge';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeVariant,
  accent = 'cyan',
  className = '',
}) {
  const accentMap = {
    cyan: 'bg-[#00311e] text-[#fef7e5]',
    emerald: 'bg-[#AAB883] text-[#00311e]',
    amber: 'bg-[#00311e] text-[#fef7e5]',
    rose: 'bg-[#335441] text-[#fef7e5]',
    slate: 'bg-[#fef7e5] text-[#00311e]',
  };

  return (
    <div
      className={`rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow transition-transform duration-150 hover:-translate-y-0.5 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#335441]/70">{title}</p>
          <p className="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-[#00311e] truncate">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#335441] ${
              accentMap[accent] || accentMap.cyan
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#335441]/15 pt-2.5">
          <span className="text-xs font-medium text-[#335441]/75">{subtitle}</span>
          {badge && <StatusBadge variant={badgeVariant}>{badge}</StatusBadge>}
        </div>
      )}
    </div>
  );
}
