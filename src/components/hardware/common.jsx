import React from 'react';
import { CloudOff, WifiOff } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import LoadingState from '../ui/LoadingState';
import StatusBadge from '../ui/StatusBadge';
import { backendConfigured } from '../../services/hardwareService';

const STATE_VARIANT = {
  online: 'success', normal: 'success', ok: 'success', frozen: 'success', calibrated: 'success', acknowledged: 'success', done: 'success',
  degraded: 'warning', stale: 'warning', warning: 'warning', warming: 'warning', not_reporting: 'warning', queued: 'warning',
  delivered: 'warning', rate_warning: 'warning', clipping: 'warning', actuator_contaminated: 'warning', clipped: 'warning',
  fault: 'danger', offline: 'danger', critical: 'danger', silent: 'danger', rejected: 'danger', expired: 'danger',
};
export const stateVariant = (state) => STATE_VARIANT[String(state)] || 'neutral';

export function StateBadge({ state, label }) {
  return (
    <StatusBadge variant={stateVariant(state)} dot>
      {label || String(state ?? 'unknown').replace(/_/g, ' ')}
    </StatusBadge>
  );
}

/** Renders children only with real data. Explains why when there is none; never fills in values. */
export function Gate({ poll, children, what = 'data', allowEmpty = false }) {
  if (!backendConfigured()) {
    return (
      <EmptyState
        icon={CloudOff}
        title="No backend configured"
        description={`Set VITE_API_BASE_URL to the AirSentry backend to see ${what}. No placeholder values are shown.`}
      />
    );
  }
  if (poll.loading && !poll.data) return <LoadingState />;
  if (poll.error && !poll.data) {
    return <ErrorState title={`Unable to load ${what}`} message={poll.error.message} onRetry={poll.refresh} />;
  }
  if (!poll.data && !allowEmpty) return <EmptyState icon={WifiOff} title={`No ${what} yet`} />;
  return (
    <>
      {poll.error && (
        <p role="status" className="mb-3 rounded-lg border-2 border-[#335441] bg-[#F7E5C1] px-3 py-2 text-xs font-bold text-[#335441]">
          Showing the last good reading. The latest request failed: {poll.error.message}
        </p>
      )}
      {children(poll.data)}
    </>
  );
}

export function Metric({ label, value, unit, hint, tone }) {
  return (
    <div className="rounded-xl border-2 border-[#335441] bg-white p-3 nb-shadow">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#335441]/70">{label}</p>
      <p className={`font-display mt-1 text-2xl font-extrabold ${tone === 'danger' ? 'text-red-700' : 'text-[#00311e]'}`}>
        {value ?? '—'}
        {value != null && unit ? <span className="ml-1 text-sm font-bold text-[#335441]/70">{unit}</span> : null}
      </p>
      {hint && <p className="mt-1 text-[11px] font-medium text-[#335441]/70">{hint}</p>}
    </div>
  );
}

export function Notice({ children, tone = 'info' }) {
  const cls = tone === 'warn' ? 'bg-[#F7E5C1]' : 'bg-[#fef7e5]';
  return <p className={`rounded-lg border-2 border-[#335441]/60 ${cls} px-3 py-2 text-xs font-semibold text-[#335441]`}>{children}</p>;
}

export const fmt = (v, digits = 2) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(digits) : '—');
export const ageText = (iso) => {
  if (!iso) return 'never';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  return s < 90 ? `${s.toFixed(0)} s ago` : `${(s / 60).toFixed(1)} min ago`;
};

export function Table({ columns, rows, empty = 'No rows' }) {
  if (!rows.length) return <p className="text-xs font-medium text-[#335441]/70">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead>
          <tr className="border-b-2 border-[#335441]/30 text-[11px] uppercase tracking-wider text-[#335441]/70">
            {columns.map((c) => (
              <th key={c.key} className="px-2 py-2 font-bold">{c.title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id ?? i} className="border-b border-[#335441]/15 align-top">
              {columns.map((c) => (
                <td key={c.key} className="px-2 py-2 font-medium text-[#00311e]">{c.render ? c.render(row) : row[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
