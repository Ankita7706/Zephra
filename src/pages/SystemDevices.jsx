import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, RefreshCw, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchSystemDevices } from '../services/monitoringService';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import { formatTimestamp } from '../utils/formatters';

export default function SystemDevices() {
  const { demoMode, apiBaseUrl } = useApp();
  const [devices, setDevices] = useState([]);
  const [isDemo, setIsDemo] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDevices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSystemDevices({ demoMode, apiBaseUrl });
      setDevices(res.devices || []);
      setIsDemo(Boolean(res.isDemo));
    } catch (err) {
      setError(err.message || 'Failed to load device inventory.');
    } finally {
      setLoading(false);
    }
  }, [demoMode, apiBaseUrl]);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  if (loading && !devices.length) return <LoadingState message="Loading prototype hardware inventory..." />;
  if (error && !devices.length) return <ErrorState message={error} onRetry={loadDevices} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#335441] bg-[#00311e] p-4 nb-shadow">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#335441]" aria-hidden="true" />
          <div className="text-xs text-[#335441]">
            <p className="font-display text-sm font-extrabold">Proposed Zephra Prototype Hardware Architecture</p>
            <p className="mt-0.5 font-medium">
              Devices are marked <strong>Demo</strong> or <strong>Offline</strong> unless a live backend heartbeat
              confirms physical connectivity. Transparent enclosure is vented and not pressure-rated.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadDevices}
          className="nb-btn inline-flex items-center gap-1.5 bg-white px-3.5 py-2 text-xs font-bold text-[#335441]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Status
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {devices.map((dev) => (
          <div
            key={dev.id}
            className="flex flex-col justify-between rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
                    <Cpu className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#335441]">{dev.name}</h3>
                    <p className="text-[11px] font-bold text-[#335441]/65">{dev.category}</p>
                  </div>
                </div>
                <StatusBadge variant={dev.status === 'Online' ? 'success' : dev.status === 'Demo' ? 'info' : 'danger'} dot>
                  {dev.status}
                </StatusBadge>
              </div>

              <p className="mt-3 text-xs font-medium leading-relaxed text-[#335441]/80">{dev.role}</p>

              <div className="mt-3 rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-2.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#335441]/70">Current Channel / Reading</span>
                  <span className="font-mono font-extrabold text-[#335441]">{dev.reading || '—'}</span>
                </div>
                <p className="mt-1.5 font-medium text-[#335441]/75">{dev.healthMessage}</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t-2 border-[#335441]/10 pt-2.5 text-[11px] font-bold text-[#335441]/60">
              <span>Last seen: {dev.lastSeen ? formatTimestamp(dev.lastSeen) : 'Never'}</span>
              <span>{isDemo && dev.status === 'Demo' ? 'Simulated Node' : dev.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
