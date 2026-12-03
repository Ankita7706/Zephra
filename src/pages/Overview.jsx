import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Gauge,
  IndianRupee,
  Zap,
  ArrowRight,
  Clock,
  Wrench,
  CheckCircle2,
  Radio,
  Crosshair,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchOverviewSnapshot } from '../services/monitoringService';
import { ILLUSTRATIVE_ENERGY_EXAMPLE } from '../data/demoData';
import StatCard from '../components/ui/StatCard';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import TooltipInfo from '../components/ui/TooltipInfo';
import ZephraLogo from '../components/ui/ZephraLogo';
import PressureChart from '../components/charts/PressureChart';
import AcousticActivityChart from '../components/charts/AcousticActivityChart';
import {
  formatCurrencyINR,
  formatPressure,
  formatRelativeTime,
  formatTimestamp,
} from '../utils/formatters';

const RANGES = ['1h', '6h', '24h', '7d'];

export default function Overview() {
  const { demoMode, apiBaseUrl, pressureUnit, maintenanceLogs, selectedPlant } = useApp();
  const [range, setRange] = useState('1h');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchOverviewSnapshot({ demoMode, apiBaseUrl, range });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to fetch overview telemetry.');
    } finally {
      setLoading(false);
    }
  }, [demoMode, apiBaseUrl, range]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !data) return <LoadingState message="Loading Zephra overview..." />;
  if (error && !data) return <ErrorState message={error} onRetry={loadData} />;

  const status = data?.status || {};
  const isDemo = Boolean(data?.isDemo);

  const suspectedCount = maintenanceLogs.filter((l) =>
    ['New', 'Needs inspection'].includes(l.status)
  ).length;
  const confirmedCount = maintenanceLogs.filter((l) =>
    ['Under maintenance', 'Retest pending'].includes(l.status)
  ).length;
  const unconfirmedCount = maintenanceLogs.filter((l) => l.status === 'Unconfirmed').length;
  const repairedCount = maintenanceLogs.filter((l) =>
    ['Repaired', 'Verified'].includes(l.status)
  ).length;
  const totalLeaks = Math.max(1, suspectedCount + confirmedCount + unconfirmedCount + repairedCount);

  const latestAcoustic = data?.acousticSeries?.[data.acousticSeries.length - 1];
  const pressureRatioPct = status.baselinePressureKpa
    ? Math.min(100, Math.max(0, Math.round((status.currentPressureKpa / status.baselinePressureKpa) * 100)))
    : 0;

  return (
    <div className="space-y-5">
      {/* Executive Telemetry Hero Banner */}
      <section className="rounded-2xl border-2 border-[#00311e] bg-[#00311e] p-5 text-[#fef7e5] nb-shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <ZephraLogo size={44} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#AAB883]">
                  {selectedPlant.shortName}
                </span>
                <StatusBadge variant={status.overallState === 'Normal' ? 'success' : 'warning'} dot>
                  {status.overallState || 'Normal'}
                </StatusBadge>
                <StatusBadge variant={isDemo ? 'info' : 'success'}>
                  {isDemo ? 'Demo Data' : 'Live Feed'}
                </StatusBadge>
              </div>
              <h2 className="font-display mt-1 text-xl font-extrabold text-[#fef7e5]">
                Compressed-Air Acoustic &amp; Pressure Health
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#AAB883]">
                Last telemetry update:{' '}
                <span className="font-mono font-bold text-[#fef7e5]">{formatRelativeTime(status.lastDataReceived)}</span>
                {' '}• Audible-band INMP441 array + rated transducer
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/live"
              className="nb-btn inline-flex items-center gap-1.5 bg-[#AAB883] px-4 py-2 text-xs font-bold text-[#00311e]"
            >
              <Radio className="h-3.5 w-3.5" />
              Live Monitoring
            </Link>
            <Link
              to="/leaks"
              className="nb-btn inline-flex items-center gap-1.5 bg-[#fef7e5] px-4 py-2 text-xs font-bold text-[#00311e]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Investigate Leaks
            </Link>
          </div>
        </div>

        {/* Quick Pressure-vs-Baseline Bar */}
        <div className="mt-4 grid grid-cols-1 gap-4 border-t-2 border-[#335441] pt-4 sm:grid-cols-3">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-[#AAB883]">
              <span>Line Pressure vs. Baseline</span>
              <span className="font-mono text-[#fef7e5]">{pressureRatioPct}% of reference</span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-[#335441] bg-[#335441]">
              <div
                className="h-full bg-[#fef7e5] transition-all"
                style={{ width: `${pressureRatioPct}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#335441] px-3.5 py-2 text-xs">
            <span className="font-bold text-[#AAB883]">Hold Decay Rate</span>
            <span className="font-mono font-extrabold text-[#fef7e5]">
              {status.pressureDecayRateKpaPerMin ?? '—'} kPa/min
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#335441] px-3.5 py-2 text-xs">
            <span className="font-bold text-[#AAB883]">Active Prototype Nodes</span>
            <span className="font-mono font-extrabold text-[#fef7e5]">
              {isDemo ? `${status.devicesDemoCount} Demo` : `${status.devicesOnline} Online`} / {status.devicesTotalConfigured || 8}
            </span>
          </div>
        </div>
      </section>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="System Status"
          value={status.overallState || 'Normal'}
          subtitle={`Updated ${formatRelativeTime(status.lastDataReceived)}`}
          badge={isDemo ? 'Demo Data' : 'Live'}
          badgeVariant={isDemo ? 'info' : 'success'}
          icon={Activity}
          accent={status.overallState === 'Normal' ? 'emerald' : 'amber'}
        />
        <StatCard
          title="Active Leak Alerts"
          value={suspectedCount + confirmedCount}
          subtitle={`${suspectedCount} suspected • ${confirmedCount} in workflow`}
          badge={suspectedCount > 0 ? 'Attention' : 'Clear'}
          badgeVariant={suspectedCount > 0 ? 'warning' : 'success'}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Current Monitored Pressure"
          value={formatPressure(status.currentPressureKpa, pressureUnit)}
          subtitle={`Baseline: ${formatPressure(status.baselinePressureKpa, pressureUnit)}`}
          badge={isDemo ? 'Demo Data' : 'Transducer'}
          badgeVariant={isDemo ? 'info' : 'neutral'}
          icon={Gauge}
          accent="cyan"
        />
        <StatCard
          title="Est. Avoidable Energy"
          value={`${ILLUSTRATIVE_ENERGY_EXAMPLE.annualEnergyKwh.toLocaleString('en-IN')} kWh/yr`}
          subtitle={`${ILLUSTRATIVE_ENERGY_EXAMPLE.dailyEnergyKwh} kWh/day (60% → 20% duty)`}
          badge="Illustrative Estimate"
          badgeVariant="info"
          icon={Zap}
          accent="cyan"
        />
        <StatCard
          title="Est. Annual Savings Opportunity"
          value={formatCurrencyINR(ILLUSTRATIVE_ENERGY_EXAMPLE.annualCostInr)}
          subtitle={`At ₹${ILLUSTRATIVE_ENERGY_EXAMPLE.tariffInrPerKwh}/kWh assumed tariff`}
          badge="Illustrative Estimate"
          badgeVariant="info"
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          title="Devices Status"
          value={isDemo ? `${status.devicesDemoCount} Demo` : `${status.devicesOnline} Online`}
          subtitle={`${status.devicesTotalConfigured || 8} prototype nodes configured`}
          badge={isDemo ? 'Demo Mode' : 'Hardware'}
          badgeVariant={isDemo ? 'info' : 'success'}
          icon={Cpu}
          accent="slate"
        />
      </div>

      {/* Section A: Leak Status Panel & Section D: Energy Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DataCard
          className="lg:col-span-2"
          title="A. Leak Status Summary"
          subtitle="Distribution of suspected, confirmed, unconfirmed, and repaired events"
          action={
            <Link
              to="/leaks"
              className="nb-btn inline-flex items-center gap-1 bg-[#00311e] px-3 py-1.5 text-xs font-bold text-[#335441]"
            >
              Investigate leaks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {/* Proportional Distribution Bar */}
          <div className="mb-4">
            <div className="flex h-3.5 w-full overflow-hidden rounded-full border-2 border-[#335441] bg-[#F7E5C1]">
              <div
                className="border-r-2 border-[#335441] bg-[#00311e]"
                style={{ width: `${(suspectedCount / totalLeaks) * 100}%` }}
                title={`Suspected: ${suspectedCount}`}
              />
              <div
                className="border-r-2 border-[#335441] bg-[#335441]"
                style={{ width: `${(confirmedCount / totalLeaks) * 100}%` }}
                title={`Active/Confirmed: ${confirmedCount}`}
              />
              <div
                className="border-r-2 border-[#335441] bg-[#F7E5C1]"
                style={{ width: `${(unconfirmedCount / totalLeaks) * 100}%` }}
                title={`Unconfirmed: ${unconfirmedCount}`}
              />
              <div
                className="bg-[#00311e]"
                style={{ width: `${(repairedCount / totalLeaks) * 100}%` }}
                title={`Repaired/Verified: ${repairedCount}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] p-3">
              <span className="text-[11px] font-bold text-[#335441]">Suspected</span>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#335441]">{suspectedCount}</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#335441] p-3 text-white">
              <span className="text-[11px] font-bold text-[#00311e]">Active / Confirmed</span>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#00311e]">{confirmedCount}</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
              <span className="text-[11px] font-bold text-[#335441]/75">Unconfirmed</span>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#335441]">{unconfirmedCount}</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] p-3">
              <span className="text-[11px] font-bold text-[#335441]">Repaired / Verified</span>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#335441]">{repairedCount}</p>
            </div>
          </div>

          <div className="mt-4 divide-y-2 divide-[#335441]/15 rounded-xl border-2 border-[#335441]">
            {maintenanceLogs.slice(0, 3).map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#335441]">{ev.assetId}</span>
                    <StatusBadge>{ev.status}</StatusBadge>
                    <StatusBadge variant={ev.severity === 'high' ? 'danger' : ev.severity === 'medium' ? 'warning' : 'neutral'}>
                      {ev.severity}
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-[#335441]/70">{ev.locationRef}</p>
                </div>
                <div className="text-right">
                  {ev.correlationConfidence !== null && ev.correlationConfidence !== undefined && (
                    <span className="block font-mono text-[11px] font-bold text-[#335441]">
                      Coherence: {(ev.correlationConfidence * 100).toFixed(0)}% {isDemo ? '(Demo)' : ''}
                    </span>
                  )}
                  <span className="text-[11px] font-medium text-[#335441]/60">{formatTimestamp(ev.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </DataCard>

        <DataCard
          title="D. Energy Advisory Overview"
          subtitle="Estimated avoidable electrical consumption (not measured savings)"
          action={<StatusBadge variant="info">Illustrative</StatusBadge>}
        >
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center font-bold text-[#335441]">
                  Loaded Duty Cycle
                  <TooltipInfo
                    term="Loaded Duty Cycle"
                    explanation="Fraction of operating time the fixed-speed compressor runs loaded. Reducing air leaks lowers wasted loaded runtime."
                  />
                </span>
                <span className="font-mono font-bold text-[#335441]">
                  {ILLUSTRATIVE_ENERGY_EXAMPLE.dutyBeforePct}% → {ILLUSTRATIVE_ENERGY_EXAMPLE.dutyAfterPct}%
                </span>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-2 text-[10px] font-bold text-[#335441]">
                  <span className="w-12">Before</span>
                  <div className="h-2.5 flex-1 rounded-full border border-[#335441] bg-white">
                    <div className="h-full rounded-full bg-[#00311e]" style={{ width: '60%' }} />
                  </div>
                  <span className="font-mono">60%</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-[#335441]">
                  <span className="w-12">After</span>
                  <div className="h-2.5 flex-1 rounded-full border border-[#335441] bg-white">
                    <div className="h-full rounded-full bg-[#00311e]" style={{ width: '20%' }} />
                  </div>
                  <span className="font-mono">20%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-white px-3 py-2">
              <span className="font-bold text-[#335441]/75">Operating Schedule</span>
              <span className="font-mono font-bold text-[#335441]">
                {ILLUSTRATIVE_ENERGY_EXAMPLE.hoursPerDay} h/day • {ILLUSTRATIVE_ENERGY_EXAMPLE.daysPerYear} d/yr
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#00311e] px-3 py-2">
              <span className="font-bold text-[#335441]">Est. Avoidable Energy</span>
              <span className="font-mono font-extrabold text-[#335441]">
                {ILLUSTRATIVE_ENERGY_EXAMPLE.annualEnergyKwh.toLocaleString('en-IN')} kWh/yr
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#00311e] px-3 py-2">
              <span className="font-bold text-[#335441]">Est. Cost Opportunity</span>
              <span className="font-mono font-extrabold text-[#335441]">
                {formatCurrencyINR(ILLUSTRATIVE_ENERGY_EXAMPLE.annualCostInr)}/yr
              </span>
            </div>
            <p className="text-[11px] font-medium leading-relaxed text-[#335441]/70">
              Based on 7.5 kW loaded input, ₹8/kWh tariff, and assumed zero unloaded power. Tyre surrogate does not
              directly measure compressor electricity.
            </p>
            <Link
              to="/energy"
              className="nb-btn inline-flex w-full items-center justify-center gap-1.5 bg-[#335441] px-3 py-2.5 text-xs font-bold text-white"
            >
              Open Energy Calculator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </DataCard>
      </div>

      {/* Section B: Pressure Trend & Section C: Acoustic Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DataCard
          title={`B. Pressure Trend (${pressureUnit})`}
          subtitle={isDemo ? 'Demo Data — Rated transducer & closed-valve baseline' : 'Rated pressure transducer'}
          action={
            <div className="flex items-center gap-1 rounded-xl border-2 border-[#335441] bg-white p-1">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                    range === r ? 'bg-[#00311e] text-[#fef7e5] border border-[#335441]' : 'text-[#335441]/65 hover:text-[#335441]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          }
        >
          <PressureChart
            data={data?.pressureSeries || []}
            unit={pressureUnit}
            loading={loading}
            error={error}
            onRetry={loadData}
          />
        </DataCard>

        <DataCard
          title="C. Acoustic Activity (Audible-Band)"
          subtitle="INMP441 I2S array (nominal ~60 Hz – 15 kHz; non-ultrasonic)"
          action={latestAcoustic && <StatusBadge>{latestAcoustic.classification}</StatusBadge>}
        >
          <AcousticActivityChart
            data={data?.acousticSeries || []}
            loading={loading}
            error={error}
            onRetry={loadData}
          />
        </DataCard>
      </div>

      {/* Section E: Recent Activity */}
      <DataCard
        title="E. Recent System Activity"
        subtitle="Leak detections, pressure hold tests, maintenance actions, and repair verifications"
        action={
          <Link
            to="/maintenance"
            className="nb-btn inline-flex items-center gap-1 bg-white px-3 py-1.5 text-xs font-bold text-[#335441]"
          >
            View maintenance logs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <div className="divide-y-2 divide-[#335441]/10">
          {(data?.recentActivity || []).map((act) => {
            const Icon =
              act.type === 'maintenance'
                ? Wrench
                : act.type === 'verification'
                  ? CheckCircle2
                  : act.type === 'leak'
                    ? AlertTriangle
                    : Clock;
            const iconBg =
              act.severity === 'warning'
                ? 'bg-[#00311e] text-[#fef7e5]'
                : act.severity === 'success'
                  ? 'bg-[#00311e] text-[#fef7e5]'
                  : 'bg-[#F7E5C1] text-[#335441]';

            return (
              <div key={act.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#335441] ${iconBg}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#335441]">{act.title}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#335441]/70">{act.detail}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-[#335441]/60">
                  {formatRelativeTime(act.timestamp)}
                </span>
              </div>
            );
          })}
        </div>
      </DataCard>
    </div>
  );
}
