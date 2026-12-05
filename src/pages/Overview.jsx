import LiveHardwareStrip from '../components/monitoring/LiveHardwareStrip';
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
      {!demoMode && <LiveHardwareStrip />}
      {/* Summary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Status"
          value={status.overallState || 'Normal'}
          subtitle={formatRelativeTime(status.lastDataReceived)}
          badge={isDemo ? 'Demo' : data?.dataSource === 'simulated' ? 'Simulated' : 'Live'}
          badgeVariant={isDemo ? 'info' : 'success'}
          icon={Activity}
          accent={status.overallState === 'Normal' ? 'emerald' : 'amber'}
        />
        <StatCard
          title="Leak Alerts"
          value={suspectedCount + confirmedCount}
          subtitle={`${suspectedCount} suspected • ${confirmedCount} active`}
          badge={suspectedCount > 0 ? 'Attention' : 'Clear'}
          badgeVariant={suspectedCount > 0 ? 'warning' : 'success'}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Pressure"
          value={formatPressure(status.currentPressureKpa, pressureUnit)}
          subtitle={`Ref: ${formatPressure(status.baselinePressureKpa, pressureUnit)}`}
          badge={isDemo ? 'Demo' : data?.dataSource === 'simulated' ? 'Simulated' : 'Live'}
          badgeVariant={isDemo ? 'info' : 'neutral'}
          icon={Gauge}
          accent="cyan"
        />
        <StatCard
          title="Avoidable Energy"
          value={`${ILLUSTRATIVE_ENERGY_EXAMPLE.annualEnergyKwh.toLocaleString('en-IN')} kWh/yr`}
          subtitle={`${ILLUSTRATIVE_ENERGY_EXAMPLE.dailyEnergyKwh} kWh/day`}
          badge="Estimate"
          badgeVariant="info"
          icon={Zap}
          accent="cyan"
        />
        <StatCard
          title="Annual Savings"
          value={formatCurrencyINR(ILLUSTRATIVE_ENERGY_EXAMPLE.annualCostInr)}
          subtitle={`₹${ILLUSTRATIVE_ENERGY_EXAMPLE.tariffInrPerKwh}/kWh`}
          badge="Estimate"
          badgeVariant="info"
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          title="Devices"
          value={isDemo ? `${status.devicesDemoCount} Demo` : `${status.devicesOnline} Online`}
          subtitle={`${status.devicesTotalConfigured || 8} total`}
          badge={isDemo ? 'Demo' : data?.dataSource === 'simulated' ? 'Simulated' : 'Live'}
          badgeVariant={isDemo ? 'info' : 'success'}
          icon={Cpu}
          accent="slate"
        />
      </div>

      {/* Leak Status Panel & Energy Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DataCard
          className="lg:col-span-2"
          title="Leak Status"
          action={
            <Link
              to="/leaks"
              className="nb-btn inline-flex items-center gap-1 bg-[#00311e] px-3 py-1.5 text-xs font-bold text-[#fef7e5]"
            >
              Investigate <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {/* Proportional Distribution Bar */}
          <div className="mb-4">
            <div className="flex h-3 w-full overflow-hidden rounded-full border-2 border-[#335441] bg-[#F7E5C1]">
              <div
                className="border-r-2 border-[#335441] bg-[#fef7e5]"
                style={{ width: `${(suspectedCount / totalLeaks) * 100}%` }}
                title={`Suspected: ${suspectedCount}`}
              />
              <div
                className="border-r-2 border-[#335441] bg-[#335441]"
                style={{ width: `${(confirmedCount / totalLeaks) * 100}%` }}
                title={`Active: ${confirmedCount}`}
              />
              <div
                className="border-r-2 border-[#335441] bg-white"
                style={{ width: `${(unconfirmedCount / totalLeaks) * 100}%` }}
                title={`Unconfirmed: ${unconfirmedCount}`}
              />
              <div
                className="bg-[#AAB883]"
                style={{ width: `${(repairedCount / totalLeaks) * 100}%` }}
                title={`Verified: ${repairedCount}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border-2 border-[#335441] bg-[#fef7e5] p-3 text-[#00311e]">
              <span className="text-[11px] font-bold">Suspected</span>
              <p className="font-display mt-1 text-2xl font-extrabold">{suspectedCount}</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#335441] p-3 text-[#fef7e5]">
              <span className="text-[11px] font-bold text-[#AAB883]">Active</span>
              <p className="font-display mt-1 text-2xl font-extrabold text-[#fef7e5]">{confirmedCount}</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-white p-3 text-[#00311e]">
              <span className="text-[11px] font-bold text-[#335441]">Unconfirmed</span>
              <p className="font-display mt-1 text-2xl font-extrabold">{unconfirmedCount}</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#AAB883] p-3 text-[#00311e]">
              <span className="text-[11px] font-bold">Verified</span>
              <p className="font-display mt-1 text-2xl font-extrabold">{repairedCount}</p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#335441]/15 rounded-xl border-2 border-[#335441]">
            {maintenanceLogs.slice(0, 3).map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-bold text-[#335441]">{ev.assetId}</span>
                  <StatusBadge>{ev.status}</StatusBadge>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  {ev.correlationConfidence !== null && ev.correlationConfidence !== undefined && (
                    <span className="font-mono font-bold text-[#335441]">
                      {(ev.correlationConfidence * 100).toFixed(0)}%
                    </span>
                  )}
                  <span className="font-mono text-[#335441]/60">{formatRelativeTime(ev.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </DataCard>

        <DataCard
          title="Energy Advisory"
          action={<StatusBadge variant="info">Estimate</StatusBadge>}
        >
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center font-bold text-[#335441]">
                  Duty Cycle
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
                  <span className="w-10">Before</span>
                  <div className="h-2.5 flex-1 rounded-full border border-[#335441] bg-white">
                    <div className="h-full rounded-full bg-[#00311e]" style={{ width: '60%' }} />
                  </div>
                  <span className="font-mono">60%</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-[#335441]">
                  <span className="w-10">After</span>
                  <div className="h-2.5 flex-1 rounded-full border border-[#335441] bg-white">
                    <div className="h-full rounded-full bg-[#AAB883]" style={{ width: '20%' }} />
                  </div>
                  <span className="font-mono">20%</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-white px-3 py-2">
              <span className="font-bold text-[#335441]/75">Schedule</span>
              <span className="font-mono font-bold text-[#335441]">
                {ILLUSTRATIVE_ENERGY_EXAMPLE.hoursPerDay}h/d • {ILLUSTRATIVE_ENERGY_EXAMPLE.daysPerYear}d/yr
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#fef7e5] px-3 py-2 text-[#00311e]">
              <span className="font-bold">Avoidable Energy</span>
              <span className="font-mono font-extrabold">
                {ILLUSTRATIVE_ENERGY_EXAMPLE.annualEnergyKwh.toLocaleString('en-IN')} kWh/yr
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#AAB883] px-3 py-2 text-[#00311e]">
              <span className="font-bold">Annual Opportunity</span>
              <span className="font-mono font-extrabold">
                {formatCurrencyINR(ILLUSTRATIVE_ENERGY_EXAMPLE.annualCostInr)}/yr
              </span>
            </div>
            <Link
              to="/energy"
              className="nb-btn inline-flex w-full items-center justify-center gap-1.5 bg-[#335441] px-3 py-2.5 text-xs font-bold text-white"
            >
              Energy Calculator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </DataCard>
      </div>

      {/* Pressure Trend & Acoustic Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DataCard
          title={`Pressure Trend (${pressureUnit})`}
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
          title="Acoustic Activity (60 Hz – 15 kHz)"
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

      {/* Recent Activity */}
      <DataCard
        title="Recent Activity"
        action={
          <Link
            to="/maintenance"
            className="nb-btn inline-flex items-center gap-1 bg-white px-3 py-1.5 text-xs font-bold text-[#335441]"
          >
            View Logs <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <div className="divide-y divide-[#335441]/10">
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
              <div key={act.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#335441] ${iconBg}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <p className="truncate text-xs font-bold text-[#335441]">{act.title}</p>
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
