/**
 * Formatting helpers for industrial telemetry, currency (INR), pressure, and timestamps.
 */

export function formatCurrencyINR(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function formatNumber(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value));
}

export function formatPressure(kpa, unit = 'kPa') {
  if (kpa === null || kpa === undefined || Number.isNaN(Number(kpa))) {
    return '—';
  }
  const val = Number(kpa);
  if (unit === 'bar') {
    return `${(val / 100).toFixed(2)} bar`;
  }
  if (unit === 'psi') {
    return `${(val * 0.145038).toFixed(1)} psi`;
  }
  return `${val.toFixed(1)} kPa`;
}

export function convertPressureValue(kpa, unit = 'kPa') {
  if (kpa === null || kpa === undefined || Number.isNaN(Number(kpa))) {
    return null;
  }
  const val = Number(kpa);
  if (unit === 'bar') return Number((val / 100).toFixed(3));
  if (unit === 'psi') return Number((val * 0.145038).toFixed(2));
  return Number(val.toFixed(2));
}

export function formatTimestamp(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatShortTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return `${Math.max(0, diffSec)}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
