import React, { useState } from 'react';
import DataCard from '../components/ui/DataCard';
import { Gate, Metric, Notice, StateBadge, Table, fmt } from '../components/hardware/common';
import { BandChart, EnvelopeChart, SpectrumChart } from '../components/hardware/Charts';
import usePolling from '../hooks/usePolling';
import useLiveSocket from '../hooks/useLiveSocket';
import { captureBandBaseline, fetchBands, fetchSpectrum, fetchWaveform, resetBandBaseline } from '../services/hardwareService';
import { useApp } from '../context/AppContext';

export default function AcousticAnalytics() {
  const { addToast } = useApp();
  const [channel, setChannel] = useState(0);
  const bands = usePolling((o) => fetchBands(o), 1000);
  const spectrum = usePolling((o) => fetchSpectrum(o), 1000);
  const wave = usePolling((o) => fetchWaveform(channel, o), 1000, [channel]);
  const [pushed, setPushed] = useState(null);
  const socket = useLiveSocket((m) => {
    if (m.type === 'acoustic_bands') setPushed(m.data);
  });

  const act = async (fn, ok) => {
    try {
      await fn();
      addToast({ title: ok, variant: 'success' });
      bands.refresh();
    } catch (e) {
      addToast({ title: 'Request refused', description: e.message, variant: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <Notice>
        The six frequency bands are <strong>proposed analytical ranges, not proven leakage signatures</strong>. Anomaly scores compare against a
        baseline you freeze. No alarm thresholds exist yet because they have not been validated on independent recordings.
      </Notice>
      <p className="text-[11px] font-bold text-[#335441]/70">
        Live push channel: {socket.status}
        {socket.gaps ? ` · ${socket.gaps} sequence gap(s)` : ''}
        {socket.reconnects ? ` · ${socket.reconnects} reconnect(s)` : ''}
      </p>
      <Gate poll={bands} what="acoustic analysis">
        {(b) =>
          !b.available ? (
            <Notice tone="warn">No analysable audio: {String(b.reason).replace(/_/g, ' ')}. The ESP32 audio stream is not arriving, so nothing is shown.</Notice>
          ) : (
            <>
              {!b.usable_for_baseline_and_models && (
                <Notice tone="warn">
                  This window is <strong>{String(b.window_status).replace(/_/g, ' ')}</strong>. It is shown for diagnosis only and is excluded from classification,
                  localization, baselines and training data.
                </Notice>
              )}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Metric label="RMS (mean)" value={fmt(b.rms_dbfs_mean, 1)} unit="dBFS" />
                <Metric label="Dominant frequency" value={b.dominant_frequency_hz != null ? fmt(b.dominant_frequency_hz, 0) : null} unit="Hz" />
                <Metric label="Max clipping" value={fmt(b.max_clipping_percent, 3)} unit="%" tone={b.max_clipping_percent > 0 ? 'danger' : undefined} />
                <Metric label="Window" value={String(b.window_status).replace(/_/g, ' ')} />
                <Metric label="Band baseline" value={b.baseline_state === 'frozen' ? 'frozen' : 'not set'} />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <DataCard title="Waveform" subtitle="Min/max envelope of the last second" action={
                  <select aria-label="microphone" value={channel} onChange={(e) => setChannel(Number(e.target.value))} className="rounded-lg border-2 border-[#335441] bg-white px-2 py-1 text-xs font-bold">
                    {[0, 1, 2, 3].map((c) => <option key={c} value={c}>MIC{c + 1}</option>)}
                  </select>}>
                  {wave.data?.available ? <EnvelopeChart bins={wave.data.bins} /> : <p className="text-xs">Waveform unavailable.</p>}
                </DataCard>
                <DataCard title="Spectrum" subtitle="Mean power spectrum across working microphones (Welch, Hann)">
                  {spectrum.data?.available ? <SpectrumChart points={spectrum.data.points} /> : <p className="text-xs">Spectrum unavailable.</p>}
                </DataCard>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <DataCard title="Frequency-band energy" subtitle="Share of 60 Hz–15 kHz energy per band">
                  <BandChart bands={(pushed?.bands && pushed.device_id === b.device_id ? pushed.bands : b.bands)} />
                </DataCard>
                <DataCard title="Band anomaly scores" subtitle="z against the frozen healthy baseline (σ floored at 0.5 dB)">
                  <Table
                    columns={[
                      { key: 'band', title: 'Band' },
                      { key: 'relative', title: 'Relative', render: (r) => (r.relative == null ? '—' : `${(100 * r.relative).toFixed(2)} %`) },
                      { key: 'anomaly_z', title: 'z', render: (r) => (r.anomaly_z == null ? 'no baseline' : r.anomaly_z.toFixed(2)) },
                    ]}
                    rows={b.bands.map((r) => ({ ...r, id: r.band }))}
                  />
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => act(() => captureBandBaseline('captured from dashboard'), 'Band baseline captured')} className="nb-btn bg-white px-3 py-2 text-xs font-bold text-[#335441]">Capture healthy baseline</button>
                    <button type="button" onClick={() => act(resetBandBaseline, 'Band baseline reset')} className="nb-btn bg-white px-3 py-2 text-xs font-bold text-[#335441]">Reset</button>
                  </div>
                </DataCard>
              </div>

              <DataCard title="Per-microphone signal quality">
                <Table
                  columns={[
                    { key: 'mic', title: 'Mic' },
                    { key: 'rms_dbfs', title: 'RMS dBFS' },
                    { key: 'clipping_percent', title: 'Clipping %' },
                    { key: 'dominant_frequency_hz', title: 'Dominant Hz', render: (c) => (c.dominant_frequency_hz != null ? c.dominant_frequency_hz.toFixed(0) : '—') },
                    { key: 'health', title: 'Channel health', render: (c) => <StateBadge state={c.health} /> },
                  ]}
                  rows={b.channels.map((c) => ({ ...c, id: c.mic }))}
                />
                <p className="mt-2 text-[11px] font-medium text-[#335441]/70">
                  Physical four-channel synchronization is unverified, so cross-channel timing from this array is not trusted.
                </p>
              </DataCard>
            </>
          )
        }
      </Gate>
    </div>
  );
}
