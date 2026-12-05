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
import ModelOutputPanel from '../components/monitoring/ModelOutputPanel';
import PressureChart from '../components/charts/PressureChart';
import { formatPressure, formatTimestamp } from '../utils/formatters';
import usePolling from '../hooks/usePolling';
import { backendConfigured, fetchAudioStatus, fetchHardware, fetchThermal } from '../services/hardwareService';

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
  const live = !demoMode && backendConfigured();
  const thermal = usePolling((o) => (live ? fetchThermal(o) : Promise.resolve(null)), 2000, [live]);
  const hardware = usePolling((o) => (live ? fetchHardware(o) : Promise.resolve(null)), 3000, [live]);
  const audio = usePolling((o) => (live ? fetchAudioStatus(o) : Promise.resolve(null)), 5000, [live]);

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
      {/* Compact Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#335441] bg-[#AAB883] px-5 py-4 text-[#00311e] nb-shadow">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
            <Radio className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#00311e]/80">
                Assessment
              </span>
              <span className="font-mono text-[11px] font-bold text-[#00311e]/75">
                • {formatTimestamp(data?.lastDataReceived)}
              </span>
            </div>
            <p className="font-display text-xl font-extrabold text-[#00311e]">{currentState}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isDemo || !data?.supportsSessionControl ? (
            <button
              type="button"
              onClick={handleDemoToggle}
              className="nb-btn inline-flex items-center gap-1.5 bg-[#fef7e5] px-3.5 py-2 text-xs font-bold text-[#00311e]"
            >
              {demoSessionActive ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  Pause Demo
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Resume Demo
                </>
              )}
            </button>
          ) : null}
          <button
            type="button"
            onClick={loadLive}
            className="nb-btn inline-flex items-center gap-1.5 bg-[#00311e] px-3.5 py-2 text-xs font-bold text-[#fef7e5]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* 4 Microphone Channel Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold text-[#00311e]">
            INMP441 Channels (60 Hz – 15 kHz)
          </h2>
          {isDemo && <StatusBadge variant="info">Simulated (Demo)</StatusBadge>}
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
          action={<StatusBadge variant={isDemo ? 'info' : 'success'}>{isDemo ? 'Demo Data' : data?.dataSource === 'simulated' ? 'Simulated (backend)' : 'Live'}</StatusBadge>}
        >
          <PressureChart data={demoSessionActive ? data?.pressureSeries || [] : []} unit={pressureUnit} height={240} />
        </DataCard>

        <CameraPanel
          streamUrl={data?.cameraStreamUrl || null}
          camera={data?.camera || null}
          subtitle="Central array camera for visual fitting correlation"
          thermal={live ? thermal.data : null}
          hardwareCamera={live ? hardware.data?.components?.find((c) => c.id === 'camera') : null}
          micSync={live ? audio.data?.physical_mic_sync : null}
        />
        <ModelOutputPanel demoMode={demoMode} apiBaseUrl={apiBaseUrl} />
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#335441] bg-white px-4 py-3 text-xs font-bold text-[#335441] nb-shadow">
        <ShieldAlert className="h-4 w-4 shrink-0 text-[#00311e]" aria-hidden="true" />
        <span>Advisory only • No autonomous compressor shutdown; operator approval required.</span>
      </div>
    </div>
  );
}
