import React from 'react';
import DataCard from '../ui/DataCard';
import ThemeToggle from '../ui/ThemeToggle';
import { Gate, Notice, StateBadge, Table } from './common';
import usePolling from '../../hooks/usePolling';
import { apiRequest } from '../../services/api';
import { fetchHardware, fetchThermal } from '../../services/hardwareService';

/** Read-only visibility of what the backend is actually running. Thresholds are changed on the backend, not here. */
export default function BackendModeCard() {
  const live = usePolling((o) => apiRequest('/api/liveness', o), 5000);
  const hardware = usePolling((o) => fetchHardware(o), 5000);
  const thermal = usePolling((o) => fetchThermal(o).catch(() => null), 10000);
  return (
    <DataCard title="Backend mode, camera and calibration" subtitle="Read-only. Derived from the running backend." action={<ThemeToggle />}>
      <Gate poll={live} what="backend mode">
        {(l) => {
          const camera = hardware.data?.components?.find((c) => c.id === 'camera');
          const array = hardware.data?.components?.find((c) => c.id === 'mic_array');
          const t = thermal.data?.thresholds;
          return (
            <div className="space-y-3">
              <p className="text-xs font-bold">
                Mode: <StateBadge state={l.mode === 'hardware' ? 'online' : 'warning'} label={l.mode} /> · data source <strong>{l.data_source}</strong>
                {l.mode === 'simulation' && ' — values are simulated'}
              </p>
              <Table
                columns={[{ key: 'k', title: 'Item' }, { key: 'v', title: 'Value' }]}
                rows={[
                  { id: 1, k: 'Camera source / device', v: camera ? `${camera.source || '—'} · ${camera.camera_id || '—'}` : 'not reported' },
                  { id: 2, k: 'Camera requested / actual', v: camera?.requested ? `${camera.requested.width}×${camera.requested.height} @ ${camera.requested.fps} / ${camera.actual ? `${camera.actual.width}×${camera.actual.height}` : 'no frame'}` : '—' },
                  { id: 3, k: 'Camera calibration', v: camera?.calibration ? `${camera.calibration.status}${camera.calibration.version ? ` (${camera.calibration.version})` : ''}` : '—' },
                  { id: 4, k: 'Microphone array calibration', v: array?.calibration?.note || array?.calibration?.status || '—' },
                  { id: 5, k: 'Thermal thresholds (provisional)', v: t ? `warning ${t.warning_delta_c} °C / z ${t.warning_z}; critical ${t.critical_delta_c} °C / z ${t.critical_z}; rate ${t.warning_rate_c_per_min} °C/min` : 'no thermal data yet' },
                ]}
              />
              <Notice>Thresholds, camera device and calibration files are set through backend environment variables (see README.backend.md). This page does not change them.</Notice>
            </div>
          );
        }}
      </Gate>
    </DataCard>
  );
}
