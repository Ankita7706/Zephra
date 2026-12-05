import React, { useMemo, useState } from 'react';
import { Thermometer } from 'lucide-react';
import DataCard from '../components/ui/DataCard';
import { Gate, Metric, Notice, StateBadge, Table, ageText, fmt } from '../components/hardware/common';
import { TrendChart } from '../components/hardware/Charts';
import usePolling from '../hooks/usePolling';
import { captureThermalBaseline, fetchThermal, fetchThermalHistory, resetThermalBaseline } from '../services/hardwareService';
import { useApp } from '../context/AppContext';

const STATE_TEXT = {
  baseline_not_set: 'No healthy baseline has been captured, so deviation and anomaly score are unavailable.',
  stale: 'The last reading is too old. Deviation is not reported for stale data.',
  sensor_unavailable: 'Every recent sample was rejected (disconnected, power-on value, out of range, or a quality flag).',
  unobserved: 'No temperature sample has been received from the device.',
};

export default function ThermalMonitoring() {
  const { addToast } = useApp();
  const status = usePolling((o) => fetchThermal(o), 1000);
  const history = usePolling((o) => fetchThermalHistory(600, o), 5000);
  const [busy, setBusy] = useState(false);

  const series = useMemo(
    () => (history.data?.items || []).map((p) => ({ t: new Date(p.at).toLocaleTimeString(), temperature_c: p.temperature_c })),
    [history.data]
  );

  const act = async (fn, ok) => {
    setBusy(true);
    try {
      await fn();
      addToast({ title: ok, variant: 'success' });
      status.refresh();
    } catch (e) {
      addToast({ title: 'Baseline request refused', description: e.message, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Notice>
        This is <strong>point-temperature monitoring</strong> from one DS18B20 at one location. It is not thermal imaging and carries no spatial
        information. Temperature never confirms a compressed-air leak on its own.
      </Notice>
      <Gate poll={status} what="temperature status">
        {(s) => {
          const t = s.thresholds || {};
          const w = s.window;
          return (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Metric label="Current" value={fmt(s.current_c, 2)} unit="°C" hint={s.age_s != null ? `${fmt(s.age_s, 1)} s old` : undefined} />
                <Metric label="Deviation ΔT" value={fmt(s.delta_c, 2)} unit="°C" hint="current − baseline median" tone={s.state === 'critical' ? 'danger' : undefined} />
                <Metric label="Anomaly score |z|" value={fmt(s.anomaly_score, 1)} hint={s.sigma_floored ? 'σ floored at sensor resolution' : 'robust (median/MAD)'} />
                <Metric label="Rate of change" value={fmt(s.rate_c_per_min, 2)} unit="°C/min" hint={s.rate_warning ? 'above warning rate' : undefined} />
                <div className="rounded-xl border-2 border-[#335441] bg-white p-3 nb-shadow">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#335441]/70">State</p>
                  <div className="mt-2"><StateBadge state={s.state} /></div>
                  <p className="mt-2 text-[11px] font-medium text-[#335441]/70">{STATE_TEXT[s.state] || s.fusion_note || 'Within the configured thresholds.'}</p>
                </div>
              </div>

              <DataCard title="Temperature history" subtitle="Valid samples only. Rejected readings are not drawn as zero.">
                {series.length ? (
                  <TrendChart
                    data={series}
                    lines={[{ key: 'temperature_c', name: 'Temperature °C' }]}
                    baseline={s.baseline?.median_c}
                    band={s.baseline ? [s.baseline.median_c - (t.warning_delta_c || 0), s.baseline.median_c + (t.warning_delta_c || 0)] : undefined}
                    unit=" °"
                  />
                ) : (
                  <p className="text-xs font-medium text-[#335441]/70">No valid samples in the history yet.</p>
                )}
                {s.baseline && <p className="mt-2 text-[11px] font-medium text-[#335441]/70">Shaded band: baseline ± warning ΔT.</p>}
              </DataCard>

              <div className="grid gap-5 lg:grid-cols-2">
                <DataCard title="Baseline" subtitle="Frozen by an operator from recent valid samples when the plant is known healthy.">
                  {s.baseline ? (
                    <dl className="grid grid-cols-2 gap-2 text-xs">
                      <dt className="font-bold">Median</dt><dd>{fmt(s.baseline.median_c, 3)} °C</dd>
                      <dt className="font-bold">Robust σ</dt><dd>{fmt(s.baseline.sigma_c, 3)} °C</dd>
                      <dt className="font-bold">Samples</dt><dd>{s.baseline.samples}</dd>
                      <dt className="font-bold">Captured</dt><dd>{ageText(s.baseline.captured_at)}</dd>
                    </dl>
                  ) : (
                    <p className="text-xs font-medium text-[#335441]/80">No baseline.</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" disabled={busy} onClick={() => act(() => captureThermalBaseline('captured from dashboard'), 'Baseline captured')} className="nb-btn bg-white px-3 py-2 text-xs font-bold text-[#335441]">
                      Capture baseline now
                    </button>
                    <button type="button" disabled={busy || !s.baseline} onClick={() => act(resetThermalBaseline, 'Baseline reset')} className="nb-btn bg-white px-3 py-2 text-xs font-bold text-[#335441]">
                      Reset
                    </button>
                  </div>
                </DataCard>

                <DataCard title="Rolling statistics and thresholds">
                  {w && (
                    <p className="mb-3 text-xs font-medium">
                      Last {w.seconds} s ({w.samples} samples): min {fmt(w.min_c)} °C · max {fmt(w.max_c)} °C · mean {fmt(w.rolling_mean_c)} °C
                    </p>
                  )}
                  <Table
                    columns={[{ key: 'name', title: 'Threshold' }, { key: 'value', title: 'Value' }]}
                    rows={[
                      { id: 1, name: 'Warning |ΔT| and |z|', value: `${t.warning_delta_c} °C and ${t.warning_z}` },
                      { id: 2, name: 'Critical |ΔT| and |z|', value: `${t.critical_delta_c} °C and ${t.critical_z}` },
                      { id: 3, name: 'Warning rate', value: `${t.warning_rate_c_per_min} °C/min` },
                    ]}
                  />
                  <p className="mt-2 text-[11px] font-medium text-[#335441]/70">Thresholds are provisional and not validated on independent data.</p>
                </DataCard>
              </div>

              <DataCard title="Measurement quality and calibration" action={<Thermometer className="h-4 w-4" aria-hidden="true" />}>
                <Table
                  columns={[{ key: 'k', title: 'Item' }, { key: 'v', title: 'Value' }]}
                  rows={[
                    { id: 1, k: 'Sensor / pin', v: `${s.sensor} on ${s.pin} (point temperature)` },
                    { id: 2, k: 'Accepted / rejected samples', v: `${s.quality?.accepted_samples} / ${s.quality?.rejected_samples}` },
                    { id: 3, k: 'Reject reasons', v: JSON.stringify(s.quality?.reject_reasons || {}) },
                    { id: 4, k: 'Resolution', v: `${s.quality?.resolution_c} °C` },
                    { id: 5, k: 'Calibration', v: `${s.quality?.calibration} (not compared with a reference thermometer)` },
                    { id: 6, k: 'Thermal array (MLX90640)', v: 'not installed' },
                  ]}
                />
              </DataCard>
            </>
          );
        }}
      </Gate>
    </div>
  );
}
