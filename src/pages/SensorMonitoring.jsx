import React, { useMemo } from 'react';
import DataCard from '../components/ui/DataCard';
import { Gate, Notice, StateBadge, ageText, fmt } from '../components/hardware/common';
import { TrendChart } from '../components/hardware/Charts';
import usePolling from '../hooks/usePolling';
import { fetchHardware, fetchTelemetryHistory } from '../services/hardwareService';

// One card per physical sensor. fields: [label, key, unit, digits]. raw = counts as sent; calibrated = engineering values.
const SENSORS = [
  { id: 'ds18b20', title: 'DS18B20 temperature', fields: [['Temperature', 'temperature_c', '°C', 2]], note: 'Point temperature, not calibrated against a reference.' },
  { id: 'ina219', title: 'INA219 power monitor', fields: [['Bus voltage', 'ina219_voltage_v', 'V', 3], ['Current', 'ina219_current_a', 'A', 4], ['Power', 'power_w', 'W', 3]], note: 'Current needs a verified shunt value; until then it is reported unavailable.' },
  { id: 'mq2', title: 'MQ-2 (ADS1115 A0)', fields: [['Raw counts', 'mq2_raw', '', 0], ['Pin voltage', 'mq2_voltage_v', 'V', 3]], note: 'Raw only. No ppm without calibration. Not a safety alarm.' },
  { id: 'mq135', title: 'MQ-135 (ADS1115 A1)', fields: [['Raw counts', 'mq135_raw', '', 0], ['Pin voltage', 'mq135_voltage_v', 'V', 3]], note: 'Raw only. No ppm without calibration. Not a safety alarm.' },
  { id: 'hx710b', title: 'HX710B 0–40 kPa', fields: [['Raw counts', 'hx710b_raw', '', 0], ['Gauge pressure (calibrated)', 'gauge_pressure_kpa', 'kPa', 2]], note: 'kPa appears only after a safe reference calibration is configured.' },
  { id: 'ads1115', title: 'ADS1115 raw channels', fields: [['A0', 'ads1115_a0_raw', '', 0], ['A1', 'ads1115_a1_raw', '', 0]], note: 'Slow analogue telemetry only.' },
];

export default function SensorMonitoring() {
  const history = usePolling((o) => fetchTelemetryHistory(300, o), 2000);
  const hardware = usePolling((o) => fetchHardware(o), 2000);
  const rows = useMemo(() => [...(history.data?.items || [])].reverse(), [history.data]);
  const comps = useMemo(() => Object.fromEntries((hardware.data?.components || []).map((c) => [c.id, c])), [hardware.data]);

  return (
    <div className="space-y-5">
      <Notice>Values come only from received telemetry. A sensor that stops reporting turns stale or faulted here. It is never filled in.</Notice>
      <Gate poll={history} what="sensor telemetry">
        {() => (
          <div className="grid gap-5 lg:grid-cols-2">
            {SENSORS.map((s) => {
              const comp = comps[s.id];
              const latest = rows.length ? rows[rows.length - 1] : null;
              const chartKey = s.fields[0][1];
              const data = rows.map((r) => ({ t: new Date(r.received_at).toLocaleTimeString(), [chartKey]: r.readings?.[chartKey] ?? null }));
              const hasData = data.some((d) => d[chartKey] != null);
              return (
                <DataCard key={s.id} title={s.title} subtitle={comp ? `${comp.pins}${comp.i2c_address ? ` · I2C ${comp.i2c_address}` : ''}` : undefined}
                  action={comp ? <StateBadge state={comp.state} /> : null}>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    {s.fields.map(([label, key, unit, digits]) => {
                      const value = latest?.readings?.[key];
                      const q = latest?.reading_quality?.[key];
                      return (
                        <React.Fragment key={key}>
                          <dt className="font-bold">{label}</dt>
                          <dd>
                            {value == null ? <span className="text-[#335441]/60">unavailable{q && q !== 'ok' && q !== 'missing' ? ` (${q})` : ''}</span> : `${fmt(value, digits)} ${unit}`}
                          </dd>
                        </React.Fragment>
                      );
                    })}
                    <dt className="font-bold">Last good reading</dt><dd>{ageText(comp?.last_reading_at)}</dd>
                    <dt className="font-bold">Update rate</dt><dd>{comp?.update_hz != null ? `${comp.update_hz} Hz` : '—'}</dd>
                    <dt className="font-bold">Errors</dt><dd>{comp?.errors ?? '—'}</dd>
                    <dt className="font-bold">Calibration</dt><dd>{comp?.calibration?.status || '—'}</dd>
                  </dl>
                  {comp?.reason && <p className="mt-2 text-[11px] font-bold text-[#335441]">{comp.reason}</p>}
                  <div className="mt-3">
                    {hasData ? <TrendChart data={data} lines={[{ key: chartKey, name: s.fields[0][0] }]} height={140} /> : <p className="text-[11px] text-[#335441]/60">No history for this sensor.</p>}
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-[#335441]/70">{s.note}</p>
                </DataCard>
              );
            })}
          </div>
        )}
      </Gate>
    </div>
  );
}
