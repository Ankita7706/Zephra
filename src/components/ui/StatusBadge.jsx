import React from 'react';

const VARIANT_STYLES = {
  success: 'bg-[#AAB883]/45 text-[#00311e] border-[#335441]/40',
  healthy: 'bg-[#AAB883]/45 text-[#00311e] border-[#335441]/40',
  verified: 'bg-[#AAB883]/45 text-[#00311e] border-[#335441]/40',
  warning: 'bg-[#00311e] text-[#fef7e5] border-[#00311e]',
  suspected: 'bg-[#00311e] text-[#fef7e5] border-[#00311e]',
  danger: 'bg-[#335441] text-[#fef7e5] border-[#335441]',
  critical: 'bg-[#335441] text-[#fef7e5] border-[#335441]',
  info: 'bg-[#fef7e5] text-[#00311e] border-[#335441]/40',
  demo: 'bg-[#fef7e5] text-[#00311e] border-[#335441]/40',
  neutral: 'bg-[#fef7e5]/60 text-[#335441] border-[#335441]/30',
};

const DOT_STYLES = {
  success: 'bg-[#00311e]',
  healthy: 'bg-[#00311e]',
  verified: 'bg-[#00311e]',
  warning: 'bg-[#fef7e5]',
  suspected: 'bg-[#fef7e5]',
  danger: 'bg-[#fef7e5]',
  critical: 'bg-[#fef7e5]',
  info: 'bg-[#00311e]',
  demo: 'bg-[#00311e]',
  neutral: 'bg-[#335441]',
};

export function getStatusVariant(status = '') {
  const s = String(status).toLowerCase();
  if (['normal', 'online', 'verified', 'passed', 'healthy', 'repaired'].includes(s)) return 'success';
  if (['high', 'critical', 'offline', 'leak confirmed for inspection', 'anomalous'].includes(s)) return 'danger';
  if (
    [
      'medium',
      'leak suspected',
      'needs inspection',
      'under maintenance',
      'retest pending',
      'acoustic anomaly detected',
      'uncertain',
      'warning',
    ].includes(s)
  ) {
    return 'warning';
  }
  if (['demo', 'demo mode', 'demo data', 'illustrative estimate'].includes(s)) return 'info';
  return 'neutral';
}

export default function StatusBadge({ children, variant, dot = false, className = '' }) {
  const resolved = variant || getStatusVariant(typeof children === 'string' ? children : '');
  const style = VARIANT_STYLES[resolved] || VARIANT_STYLES.neutral;
  const dotStyle = DOT_STYLES[resolved] || DOT_STYLES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${style} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} aria-hidden="true" />}
      {children}
    </span>
  );
}
