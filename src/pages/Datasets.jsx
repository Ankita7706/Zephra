import React, { useState } from 'react';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import { Gate, Metric, Notice, StateBadge, Table, ageText } from '../components/hardware/common';
import usePolling from '../hooks/usePolling';
import {
  completeDatasetSession, createDatasetSession, fetchDatasetRecordings, fetchDatasetSessions, fetchDatasetStatistics, startRecording, stopRecording,
} from '../services/hardwareService';
import { useApp } from '../context/AppContext';

const CLASSES = {
  normal: { leak_present: false, background_noise_present: false, leak_size_category: 'none' },
  background_noise: { leak_present: false, background_noise_present: true, leak_size_category: 'none' },
  leakage: { leak_present: true, background_noise_present: false, leak_size_category: 'small' },
};

export default function Datasets() {
  const { addToast } = useApp();
  const stats = usePolling((o) => fetchDatasetStatistics(o), 5000);
  const sessions = usePolling((o) => fetchDatasetSessions(o), 4000);
  const recordings = usePolling((o) => fetchDatasetRecordings(o), 4000);
  const [description, setDescription] = useState('');
  const [form, setForm] = useState({ session: '', audio: '1', klass: 'normal', seconds: 10, size: 'small', notes: '' });

  const call = async (fn, ok) => {
    try {
      const result = await fn();
      addToast({ title: ok, variant: 'success' });
      sessions.refresh(); recordings.refresh(); stats.refresh();
      return result;
    } catch (e) {
      addToast({ title: 'Request refused', description: e.message, variant: 'error' });
      return null;
    }
  };

  const labels = () => ({ acoustic_class: form.klass, ...CLASSES[form.klass],
    ...(form.klass === 'leakage' ? { leak_size_category: form.size } : {}), operator_notes: form.notes || undefined });

  return (
    <div className="space-y-5">
      <Notice>Measured and simulated sessions are separate: a session carries one data source and a backend only accepts the source it runs in. Recordings with a microphone synchronization of “unverified” are not valid localization evidence.</Notice>
      <Gate poll={stats} what="dataset statistics">
        {(s) => (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Metric label="Sessions" value={s.session_count} />
            <Metric label="Recordings" value={s.recording_count} hint={`${(s.duration_seconds / 60).toFixed(1)} min`} />
            <Metric label="Measured / simulated" value={`${s.source_counts?.measured ?? 0} / ${s.source_counts?.simulated ?? 0}`} />
            <Metric label="Classes n/l/b" value={`${s.class_counts?.normal} / ${s.class_counts?.leakage} / ${s.class_counts?.background_noise}`} />
            <Metric label="Quality v/w/r" value={`${s.quality_counts?.valid} / ${s.quality_counts?.warning} / ${s.quality_counts?.rejected}`} />
          </div>
        )}
      </Gate>

      <div className="grid gap-5 lg:grid-cols-2">
        <DataCard title="Sessions">
          <div className="mb-3 flex gap-2">
            <input aria-label="session description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Session description"
              className="min-w-0 flex-1 rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5 text-xs" />
            <button type="button" disabled={!description.trim()} className="nb-btn bg-white px-3 py-1.5 text-xs font-bold text-[#335441] disabled:opacity-40"
              onClick={async () => { const r = await call(() => createDatasetSession({ description: description.trim() }), 'Session created'); if (r?.session_id || r?.id) setForm((f) => ({ ...f, session: r.session_id || r.id })); setDescription(''); }}>
              New session
            </button>
          </div>
          <Gate poll={sessions} what="sessions" allowEmpty>
            {(rows) => (
              <Table
                columns={[
                  { key: 'description', title: 'Description', render: (r) => r.description || r.session_id?.slice(0, 8) },
                  { key: 'data_source', title: 'Source', render: (r) => <StatusBadge variant={r.data_source === 'measured' ? 'success' : 'info'}>{r.data_source}</StatusBadge> },
                  { key: 'status', title: 'Status', render: (r) => <StateBadge state={r.status === 'open' ? 'warning' : 'online'} label={r.status} /> },
                  { key: 'mic', title: 'Mic sync', render: (r) => r.physical_mic_sync || 'unverified' },
                  { key: 'act', title: '', render: (r) => (r.status === 'open' ? (
                    <span className="flex gap-1">
                      <button type="button" className="underline" onClick={() => setForm((f) => ({ ...f, session: r.session_id }))}>select</button>
                      <button type="button" className="underline" onClick={() => call(() => completeDatasetSession(r.session_id), 'Session completed')}>complete</button>
                    </span>) : null) },
                ]}
                rows={(Array.isArray(rows) ? rows : []).map((r) => ({ ...r, id: r.session_id }))}
                empty="No sessions"
              />
            )}
          </Gate>
        </DataCard>

        <DataCard title="Start a labelled recording" subtitle="Records the live ASV1 audio and sensor window for a fixed duration.">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="col-span-2">Session ID<input aria-label="session id" value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })} className="mt-1 w-full rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5" /></label>
            <label>Audio device numeric ID<input aria-label="audio device id" value={form.audio} onChange={(e) => setForm({ ...form, audio: e.target.value })} className="mt-1 w-full rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5" /></label>
            <label>Duration (s)<input type="number" min="1" max="600" value={form.seconds} onChange={(e) => setForm({ ...form, seconds: e.target.value })} className="mt-1 w-full rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5" /></label>
            <label>Label<select aria-label="label" value={form.klass} onChange={(e) => setForm({ ...form, klass: e.target.value })} className="mt-1 w-full rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5">
              <option value="normal">normal</option><option value="background_noise">background noise</option><option value="leakage">leakage</option></select></label>
            {form.klass === 'leakage' && <label>Leak size<select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="mt-1 w-full rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5"><option>small</option><option>medium</option><option>large</option><option>unknown</option></select></label>}
            <label className="col-span-2">Operator notes<input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full rounded-lg border-2 border-[#335441] bg-white px-2 py-1.5" /></label>
          </div>
          <button type="button" disabled={!form.session || !form.audio} className="nb-btn mt-3 bg-white px-3 py-2 text-xs font-bold text-[#335441] disabled:opacity-40"
            onClick={() => call(() => startRecording({ session_id: form.session, audio_device_id: Number(form.audio), duration_seconds: Number(form.seconds), labels: labels() }), 'Recording started')}>
            Start recording
          </button>
        </DataCard>
      </div>

      <DataCard title="Recordings and quality">
        <Gate poll={recordings} what="recordings" allowEmpty>
          {(rows) => (
            <Table
              columns={[
                { key: 'run_id', title: 'Run', render: (r) => String(r.run_id || r.id || '').slice(0, 8) },
                { key: 'status', title: 'Status', render: (r) => r.status },
                { key: 'quality', title: 'Quality', render: (r) => <StateBadge state={r.quality?.status === 'valid' ? 'online' : r.quality?.status === 'rejected' ? 'fault' : 'warning'} label={r.quality?.status || r.quality_status || '—'} /> },
                { key: 'data_source', title: 'Source' },
                { key: 'started_at', title: 'Started', render: (r) => ageText(r.started_at) },
                { key: 'act', title: '', render: (r) => (r.status === 'recording' || r.status === 'active' ? <button type="button" className="underline" onClick={() => call(() => stopRecording(r.run_id), 'Recording stopped')}>stop</button> : null) },
              ]}
              rows={(Array.isArray(rows) ? rows : rows?.items || []).map((r) => ({ ...r, id: r.run_id || r.id }))}
              empty="No recordings"
            />
          )}
        </Gate>
        <p className="mt-2 text-[11px] font-medium text-[#335441]/70">Buzzer-contaminated windows are excluded from ordinary training datasets by the backend.</p>
      </DataCard>
    </div>
  );
}
