import React, { useState } from 'react';
import DataCard from '../components/ui/DataCard';
import { Gate, Notice, StateBadge, Table, ageText, fmt } from '../components/hardware/common';
import usePolling from '../hooks/usePolling';
import { fetchCommands, fetchHardware, fetchHardwareHistory, fetchHardwareLogs, sendCommand } from '../services/hardwareService';
import { useApp } from '../context/AppContext';

const TESTS = [
  ['test_beep', 'Test beep (0.3 s)'], ['suspected', 'Suspected-leak pattern'], ['confirmed', 'Confirmed-leak pattern'],
  ['ack', 'Acknowledge alarm'], ['mute', 'Mute 5 min'], ['off', 'Buzzer off'], ['oled_test', 'OLED test'], ['i2c_scan', 'I2C scan'],
];

export default function HardwareDiagnostics() {
  const { addToast } = useApp();
  const hardware = usePolling((o) => fetchHardware(o), 2000);
  const logs = usePolling((o) => fetchHardwareLogs(100, o), 3000);
  const history = usePolling((o) => fetchHardwareHistory(60, o), 10000);
  const device = hardware.data?.device_id;
  const commands = usePolling((o) => (device ? fetchCommands(device, o) : Promise.resolve({ items: [] })), 2000, [device]);
  const [busy, setBusy] = useState(null);

  const run = async (action) => {
    setBusy(action);
    try {
      await sendCommand(device, action, action === 'mute' ? 300 : undefined);
      addToast({ title: `Command queued: ${action}`, description: 'It is only done when the device acknowledges it.', variant: 'info' });
      commands.refresh();
    } catch (e) {
      addToast({ title: 'Command refused', description: e.message, variant: 'error' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <Notice>
        Status is derived from what has actually been received. A configured part that has never reported shows <strong>not observed</strong>, not online.
      </Notice>
      <Gate poll={hardware} what="hardware status">
        {(h) => {
          const supported = new Set(h.supported_commands || []);
          return (
            <>
              <DataCard title="Controller" subtitle={h.device_id ? `Device ${h.device_id}` : 'No device observed'} action={<StateBadge state={h.device_state} />}>
                <p className="text-xs font-medium">
                  Firmware: {h.firmware_version || 'not reported'} · last heard {h.device_age_s != null ? `${fmt(h.device_age_s, 1)} s ago` : 'never'} · mode {h.data_source || '—'}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#335441]/70">Not part of this build: {h.excluded_hardware.join(', ')}.</p>
              </DataCard>

              <DataCard title="Components" noPadding>
                <div className="p-3">
                  <Table
                    columns={[
                      { key: 'name', title: 'Component', render: (c) => <span className="font-bold">{c.name}</span> },
                      { key: 'pins', title: 'Pins' },
                      { key: 'i2c_address', title: 'I2C', render: (c) => c.i2c_address || '—' },
                      { key: 'state', title: 'Status', render: (c) => <StateBadge state={c.state} /> },
                      { key: 'reason', title: 'Why', render: (c) => c.reason || '—' },
                      { key: 'cal', title: 'Calibration', render: (c) => c.calibration?.status || '—' },
                      { key: 'last', title: 'Last reading', render: (c) => ageText(c.last_reading_at) },
                      { key: 'hz', title: 'Hz', render: (c) => (c.update_hz ?? c.measured_fps ?? '—') },
                      { key: 'errors', title: 'Errors' },
                    ]}
                    rows={h.components}
                  />
                </div>
              </DataCard>

              <div className="grid gap-5 lg:grid-cols-2">
                <DataCard title="Hardware tests" subtitle="Whitelisted and bounded. The device must declare support for each.">
                  <div className="flex flex-wrap gap-2">
                    {TESTS.map(([action, label]) => {
                      const ok = supported.has(action) && device;
                      return (
                        <button key={action} type="button" disabled={!ok || busy === action} onClick={() => run(action)}
                          title={ok ? '' : 'The firmware has not declared support for this command'}
                          className="nb-btn bg-white px-3 py-2 text-xs font-bold text-[#335441] disabled:opacity-40">
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  {!supported.size && <p className="mt-3 text-[11px] font-bold text-[#335441]">No commands are available: the connected firmware has not reported any supported commands.</p>}
                  <div className="mt-4">
                    <Table
                      columns={[
                        { key: 'created_at', title: 'Queued', render: (c) => ageText(c.created_at) },
                        { key: 'action', title: 'Action' },
                        { key: 'state', title: 'State', render: (c) => <StateBadge state={c.state} /> },
                        { key: 'result', title: 'Result', render: (c) => c.result || '—' },
                      ]}
                      rows={[...(commands.data?.items || [])].reverse().slice(0, 8)}
                      empty="No commands yet"
                    />
                  </div>
                </DataCard>

                <DataCard title="Diagnostic log" subtitle="Lines reported by the firmware">
                  <pre className="max-h-64 overflow-auto rounded-lg bg-[#fef7e5] p-3 text-[11px] leading-5">
                    {(logs.data?.items || []).map((l) => `${new Date(l.at).toLocaleTimeString()}  ${l.line}`).join('\n') || 'No log lines received.'}
                  </pre>
                </DataCard>
              </div>

              <DataCard title="Health history" subtitle={`Sampled every ${history.data?.interval_s ?? '—'} s since the backend started. Not persisted.`}>
                {history.data?.items?.length ? (
                  <div className="flex flex-wrap gap-1" aria-label="state timeline">
                    {history.data.items.map((p) => {
                      const bad = Object.values(p.states).filter((s) => ['fault', 'offline', 'stale', 'degraded'].includes(s)).length;
                      return <span key={p.at} title={`${p.at}: ${bad} component(s) not healthy`} className={`h-4 w-2 rounded-sm ${p.device_state !== 'online' ? 'bg-red-700' : bad ? 'bg-amber-500' : 'bg-emerald-700'}`} />;
                    })}
                  </div>
                ) : <p className="text-xs">No history yet.</p>}
              </DataCard>
            </>
          );
        }}
      </Gate>
    </div>
  );
}
