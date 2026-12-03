import React, { useCallback, useEffect, useState } from 'react';
import { Radio, Play, Square, RefreshCw, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchLiveMonitoring } from '../services/monitoringService';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import MicrophoneCard from '../components/monitoring/MicrophoneCard';
import CameraPanel from '../components/monitoring/CameraPanel';
import PressureChart from '../components/charts/PressureChart';
import { formatPressure, formatTimestamp } from '../utils/formatters';

const POSSIBLE_STATES = [
  'Normal',
  'Acoustic anomaly detected',
  'Leak suspected',
  'Leak evidence unconfirmed',
  'Leak confirmed for inspection',
  'Data unavailable',
];

export default function LiveMonitoring() {
  const { demoMode, apiBaseUrl, pressureUnit, addToast } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [demoSessionActive, setDemoSessionActive] = useState(true);

  const loadLive = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLiveMonitoring({ demoMode, apiBaseUrl });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load live monitoring feed.');
    } finally {
      setLoading(false);
    }
  }, [demoMode, apiBaseUrl]);

  useEffect(() => {
    loadLive();
  }, [loadLive]);

  if (loading && !data) return <LoadingState message="Connecting to monitoring feed..." />;
  if (error && !data) return <ErrorState message={error} onRetry={loadLive} />;

  const isDemo = Boolean(data?.isDemo);
  const currentState = demoSessionActive ? data?.overallState || 'Data unavailable' : 'Data unavailable';

  const handleDemoToggle = () => {
    const next = !demoSessionActive;
    setDemoSessionActive(next);
    addToast({
      title: next ? 'Demo visualization resumed' : 'Demo visualization paused',
      description: 'Demo-only UI control — does not command physical ESP32 hardware.',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-5">
      {/* Prominent Status Banner */}
      <div className="rounded-2xl border-2 border-[#335441] bg-[#335441] p-5 text-white nb-shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#00311e]">
                  Current Assessment
                </span>
                <StatusBadge variant={isDemo ? 'info' : 'success'}>
                  {data?.connectionState || (isDemo ? 'Demo Mode' : 'Online')}
                </StatusBadge>
              </div>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#00311e]">{currentState}</p>
              <p className="mt-0.5 text-xs font-medium text-[#00311e]">
                Last data received: <span className="font-mono font-bold text-white">{formatTimestamp(data?.lastDataReceived)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isDemo || !data?.supportsSessionControl ? (
              <button
                type="button"
                onClick={handleDemoToggle}
                className="nb-btn inline-flex items-center gap-1.5 bg-white px-4 py-2 text-xs font-bold text-[#335441]"
              >
                {demoSessionActive ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    Pause Demo Feed (UI Only)
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Resume Demo Feed (UI Only)
                  </>
                )}
              </button>
            ) : null}
            <button
              type="button"
              onClick={loadLive}
              className="nb-btn inline-flex items-center gap-1.5 bg-[#00311e] px-4 py-2 text-xs font-bold text-[#335441]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Snapshot
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-[#335441] pt-3">
          <span className="text-[11px] font-bold text-[#00311e]">Status states:</span>
          {POSSIBLE_STATES.map((st) => (
            <StatusBadge key={st} variant={st === currentState ? 'warning' : 'neutral'}>
              {st}
            </StatusBadge>
          ))}
        </div>
      </div>

      {/* 4 Microphone Channel Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold text-[#335441]">
            INMP441 Microphone Channels (Audible-Band I2S: 60 Hz – 15 kHz)
          </h2>
          {isDemo && <StatusBadge variant="info">Simulated Activity Indicators</StatusBadge>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(data?.channels || []).map((ch) => (
            <MicrophoneCard key={ch.id} channel={ch} isDemo={isDemo} hasRealSamples={!isDemo} />
          ))}
        </div>
      </div>

      {/* Pressure + Camera */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DataCard
          className="lg:col-span-2"
          title={`Live Pressure Trend (${pressureUnit})`}
          subtitle={`Current reading: ${formatPressure(data?.currentPressureKpa, pressureUnit)}`}
          action={<StatusBadge variant={isDemo ? 'info' : 'success'}>{isDemo ? 'Demo Data' : 'Live'}</StatusBadge>}
        >
          <PressureChart data={demoSessionActive ? data?.pressureSeries || [] : []} unit={pressureUnit} height={240} />
        </DataCard>

        <CameraPanel
          streamUrl={data?.cameraStreamUrl || null}
          subtitle="Central array camera for visual fitting correlation"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#335441] bg-white p-4 text-xs font-medium text-[#335441] nb-shadow">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#335441]" aria-hidden="true" />
        <p>
          <strong>Human-in-the-loop safety:</strong> Zephra does not perform autonomous compressor shutdown or hardware
          actuation. All inspection and repair actions require operator verification.
        </p>
      </div>
    </div>
  );
}
