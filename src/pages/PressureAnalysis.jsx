import React, { useCallback, useEffect, useState } from 'react';
import { Gauge, Thermometer, TrendingDown, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchPressureAnalysis } from '../services/monitoringService';
import StatCard from '../components/ui/StatCard';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import TooltipInfo from '../components/ui/TooltipInfo';
import PressureChart from '../components/charts/PressureChart';
import { formatPressure, formatTimestamp } from '../utils/formatters';

const RANGES = ['1h', '6h', '24h', '7d'];

const EVIDENCE_INTERPRETATIONS = [
  {
    state: 'Leak evidence consistent',
    condition: 'Abnormal pressure decay + persistent acoustic candidate',
    variant: 'danger',
  },
  {
    state: 'Unlocalized pressure anomaly',
    condition: 'Pressure anomaly without reliable acoustic localization',
    variant: 'warning',
  },
  {
    state: 'Unconfirmed acoustic anomaly',
    condition: 'Acoustic anomaly without corroborating pressure decay',
    variant: 'warning',
  },
  {
    state: 'Unable to determine',
    condition: 'Insufficient, noisy, or missing sensor data',
    variant: 'neutral',
  },
];

export default function PressureAnalysis() {
  const { demoMode, apiBaseUrl, pressureUnit } = useApp();
  const [range, setRange] = useState('1h');
  const [sessionId, setSessionId] = useState('sess-hold-01');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchPressureAnalysis({ demoMode, apiBaseUrl, range, sessionId });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load pressure analysis.');
    } finally {
      setLoading(false);
    }
  }, [demoMode, apiBaseUrl, range, sessionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !data) return <LoadingState message="Loading pressure analytics..." />;
  if (error && !data) return <ErrorState message={error} onRetry={loadData} />;

  const isDemo = Boolean(data?.isDemo);
  const activeSession = data?.activeSession;
  const annotatedEvents = (data?.pressureSeries || []).filter((p) => Boolean(p.annotation));

  return (
    <div className="space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Current Pressure"
          value={formatPressure(data?.currentPressureKpa, pressureUnit)}
          subtitle={`Baseline: ${formatPressure(data?.baselinePressureKpa, pressureUnit)}`}
          badge={isDemo ? 'Demo Data' : 'Transducer'}
          badgeVariant={isDemo ? 'info' : 'neutral'}
          icon={Gauge}
          accent="cyan"
        />
        <StatCard
          title="Pressure Decay Rate"
          value={`${activeSession?.decayRateKpaPerMin ?? '—'} kPa/min`}
          subtitle="Closed-valve hold slope"
          badge={Math.abs(activeSession?.decayRateKpaPerMin || 0) > 0.5 ? 'Abnormal Decay' : 'Within Baseline'}
          badgeVariant={Math.abs(activeSession?.decayRateKpaPerMin || 0) > 0.5 ? 'warning' : 'success'}
          icon={TrendingDown}
          accent="amber"
        />
        <StatCard
          title="Enclosure / Ambient Temp"
          value={activeSession?.tempC !== undefined ? `${activeSession.tempC} °C` : 'Not available'}
          subtitle="DS18B20 1-Wire sensor"
          badge={activeSession?.tempC !== undefined ? (isDemo ? 'Demo Data' : 'Installed') : 'Optional'}
          badgeVariant={isDemo ? 'info' : 'neutral'}
          icon={Thermometer}
          accent="slate"
        />
        <StatCard
          title="Corroboration Verdict"
          value={activeSession?.interpretation || 'Unable to determine'}
          subtitle="Acoustic + pressure cross-check"
          badge={activeSession?.acousticCandidatePresent ? 'Acoustic Match' : 'No Acoustic Match'}
          badgeVariant={activeSession?.acousticCandidatePresent ? 'warning' : 'neutral'}
          icon={Info}
          accent="rose"
        />
      </div>

      {/* Session Selector & Chart */}
      <DataCard
        title={`Pressure-Over-Time & Closed-Valve Baseline (${pressureUnit})`}
        subtitle="Annotated with valve open/close, suspected leak onset, and post-repair retest markers"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="session-select" className="sr-only">
              Select Hold Test Session
            </label>
            <select
              id="session-select"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="h-9 rounded-xl border-2 border-[#335441] bg-white px-2.5 text-xs font-bold text-[#335441] focus:outline-none"
            >
              {(data?.sessions || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1 rounded-xl border-2 border-[#335441] bg-white p-1">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                    range === r ? 'bg-[#00311e] text-[#fef7e5] border border-[#335441]' : 'text-[#335441]/65 hover:text-[#335441]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <PressureChart
          data={data?.pressureSeries || []}
          unit={pressureUnit}
          loading={loading}
          error={error}
          onRetry={loadData}
          height={300}
        />

        {annotatedEvents.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t-2 border-[#335441]/15 pt-3">
            <span className="text-[11px] font-bold text-[#335441]/70">Annotated events:</span>
            {annotatedEvents.map((ev) => (
              <span
                key={`${ev.timestamp}-${ev.annotation}`}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#335441] bg-[#00311e] px-2.5 py-0.5 text-[11px] font-bold text-[#335441]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#335441]" />
                {ev.annotation} ({ev.label})
              </span>
            ))}
          </div>
        )}
      </DataCard>

      {/* Evidence Interpretation Matrix + Prototype Limitation */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DataCard
          title="Evidence Interpretation Rules"
          subtitle="How Zephra combines pressure decay and acoustic localization"
        >
          <div className="space-y-2.5">
            {EVIDENCE_INTERPRETATIONS.map((item) => {
              const isActive = activeSession?.interpretation === item.state;
              return (
                <div
                  key={item.state}
                  className={`flex items-center justify-between gap-3 rounded-xl border-2 border-[#335441] px-3.5 py-2.5 text-xs ${
                    isActive ? 'bg-[#00311e] nb-shadow' : 'bg-white'
                  }`}
                >
                  <div>
                    <p className="font-bold text-[#335441]">{item.state}</p>
                    <p className="text-[11px] font-medium text-[#335441]/70">{item.condition}</p>
                  </div>
                  <StatusBadge variant={item.variant}>{isActive ? 'Current' : 'Rule'}</StatusBadge>
                </div>
              );
            })}
          </div>
        </DataCard>

        <DataCard
          title="Quantitative Flow-Rate Limitation"
          subtitle="Prototype physical surrogate boundary"
        >
          <div className="space-y-3 text-xs font-medium leading-relaxed text-[#335441]/80">
            <p className="flex items-center font-bold text-[#335441]">
              Why Zephra does not infer volumetric air-flow rate (SCFM / L/min) here
              <TooltipInfo
                term="Pressure Decay"
                explanation="Rate of pressure drop during a closed-valve hold test. Converting dP/dt into volumetric leak flow requires a rigid, known effective volume."
              />
            </p>
            <p>
              In the benchtop prototype, a bicycle tyre is used as a physical pneumatic surrogate. Tyre wall compliance
              (elastic expansion/contraction with pressure) and unknown effective internal volume prevent accurate
              quantitative air-flow inference from <code className="rounded border border-[#335441] bg-[#F7E5C1] px-1 py-0.5 font-mono">dP/dt</code> alone.
            </p>
            <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] p-3 text-[11px] font-medium text-[#fef7e5]">
              <strong>Safety &amp; Testbed Note:</strong> The transparent electronics enclosure is vented and not
              pressure-rated. Never puncture an inflated tyre or bypass rated pneumatic fittings during testing.
            </div>
            {activeSession && (
              <p className="text-[11px] font-bold text-[#335441]/60">
                Active session logged: {formatTimestamp(activeSession.date)}
              </p>
            )}
          </div>
        </DataCard>
      </div>
    </div>
  );
}
