import React from 'react';
import { Metric, StateBadge, fmt } from '../hardware/common';
import usePolling from '../../hooks/usePolling';
import {
  backendConfigured, fetchBands, fetchFusionLatest, fetchHardware, fetchLatestTelemetry, fetchThermal,
} from '../../services/hardwareService';

/** Real values only. Anything the hardware has not delivered is shown as unavailable. */
export default function LiveHardwareStrip() {
  const live = backendConfigured();
  const telemetry = usePolling((o) => (live ? fetchLatestTelemetry(o) : Promise.resolve(null)), 2000, [live]);
  const thermal = usePolling((o) => (live ? fetchThermal(o).catch(() => null) : Promise.resolve(null)), 2000, [live]);
  const hardware = usePolling((o) => (live ? fetchHardware(o) : Promise.resolve(null)), 3000, [live]);
  const bands = usePolling((o) => (live ? fetchBands(o) : Promise.resolve(null)), 3000, [live]);
  const fusion = usePolling((o) => (live ? fetchFusionLatest(o).catch(() => null) : Promise.resolve(null)), 3000, [live]);
  if (!live) return null;
  const r = telemetry.data?.readings || {};
  const e = telemetry.data?.electrical || {};
  const devices = hardware.data;
  const maxZ = bands.data?.available ? Math.max(0, ...bands.data.bands.map((b) => Math.abs(b.anomaly_z ?? 0))) : null;
  return (
    <section aria-label="Live hardware" className="space-y-2">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-sm font-extrabold text-[#335441]">Live hardware</h2>
        {devices && <StateBadge state={devices.device_state} label={`ESP32 ${devices.device_state}`} />}
        {telemetry.error && <span className="text-[11px] font-bold text-[#9a3412]">backend unreachable</span>}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-8">
        <Metric label="Pressure" value={r.gauge_pressure_kpa != null ? fmt(r.gauge_pressure_kpa, 1) : null} unit="kPa" hint={r.hx710b_raw != null ? `raw ${r.hx710b_raw}, uncalibrated` : 'unavailable'} />
        <Metric label="Temperature" value={fmt(thermal.data?.current_c, 1)} unit="°C" hint={thermal.data?.state?.replace(/_/g, ' ')} />
        <Metric label="Voltage" value={r.ina219_voltage_v != null ? fmt(r.ina219_voltage_v, 2) : r.dc_voltage_v != null ? fmt(r.dc_voltage_v, 2) : null} unit="V" />
        <Metric label="Current" value={r.ina219_current_a != null ? fmt(r.ina219_current_a, 3) : r.dc_current_a != null ? fmt(r.dc_current_a, 3) : null} unit="A" hint={r.ina219_current_a == null && r.dc_current_a == null ? 'needs verified shunt' : undefined} />
        <Metric label="Power" value={e.power_calculated_w != null ? fmt(e.power_calculated_w, 1) : r.power_w != null ? fmt(r.power_w, 1) : null} unit="W" />
        <Metric label="Acoustic anomaly" value={maxZ != null ? fmt(maxZ, 1) : null} hint={bands.data?.available ? (bands.data.baseline_state === 'frozen' ? 'max |z| over bands' : 'no band baseline') : 'no audio'} />
        <Metric label="Leakage confidence" value={fusion.data?.evidence_score != null ? fmt(fusion.data.evidence_score, 2) : null} hint={fusion.data?.state?.replace(/_/g, ' ') || 'no fusion result'} />
        <Metric label="Components online" value={devices ? `${devices.components.filter((c) => c.state === 'online').length}/${devices.components.length}` : null} />
      </div>
    </section>
  );
}
