import React, { useCallback, useEffect, useState } from 'react';
import { Crosshair, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchLeakDetectionData } from '../services/leakService';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import TooltipInfo from '../components/ui/TooltipInfo';
import CameraPanel from '../components/monitoring/CameraPanel';
import MicrophoneArray from '../components/monitoring/MicrophoneArray';
import LocalizationHeatmap from '../components/monitoring/LocalizationHeatmap';
import { formatTimestamp } from '../utils/formatters';

export default function LeakDetection() {
  const { demoMode, apiBaseUrl } = useApp();
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLeakDetectionData({ demoMode, apiBaseUrl });
      setData(res);
      if (res.events?.length && !selectedId) {
        setSelectedId(res.events[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch leak detection data.');
    } finally {
      setLoading(false);
    }
  }, [demoMode, apiBaseUrl, selectedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !data) return <LoadingState message="Loading GCC-PHAT localization data..." />;
  if (error && !data) return <ErrorState message={error} onRetry={loadData} />;

  const events = data?.events || [];
  const selectedEvent = events.find((e) => e.id === selectedId) || events[0] || null;
  const isDemo = Boolean(data?.isDemo);

  return (
    <div className="space-y-5">
      {/* Technical Method Banner */}
      <div className="flex items-start gap-3 rounded-2xl border-2 border-[#335441] bg-[#00311e] p-4 text-xs text-[#335441] nb-shadow">
        <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#335441]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-display text-sm font-extrabold text-[#335441]">
            Acoustic Localization Method: GCC-PHAT (Generalized Cross-Correlation with Phase Transform)
            <TooltipInfo
              term="GCC-PHAT"
              explanation="Computes time-difference-of-arrival (TDOA) between microphone pairs with phase whitening to estimate likely source direction in reverberant environments."
            />
          </p>
          <p className="font-medium leading-relaxed">
            The 4-channel planar INMP441 array (audible band ~60 Hz – 15 kHz) estimates relative arrival-time differences
            to infer a likely direction or candidate region. A planar array has front/back ambiguity and weak range
            observability, so Zephra reports directional cues rather than exact 3D coordinates or guaranteed distance.
            A sound anomaly alone is never treated as proof of an air leak without pressure corroboration.
          </p>
        </div>
      </div>

      {/* Visual Array + 2D Localization + Camera */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DataCard
          title="2D Localization Plane"
          subtitle="Candidate direction / region estimate"
          action={<StatusBadge variant={isDemo ? 'info' : 'success'}>{isDemo ? 'Demo Data' : 'Live'}</StatusBadge>}
        >
          <LocalizationHeatmap selectedEvent={selectedEvent} />
        </DataCard>

        <DataCard
          title="Planar Microphone Array Layout"
          subtitle="4× INMP441 around central USB webcam"
        >
          <MicrophoneArray channels={data?.channels || []} />
          <div className="mt-4 space-y-2">
            {(data?.channels || []).map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#F7E5C1] px-3 py-1.5 text-[11px]"
              >
                <span className="font-bold text-[#335441]">{ch.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#335441]">{ch.rmsDb} dBFS</span>
                  <StatusBadge variant={ch.snrLabel === 'Elevated' ? 'warning' : 'success'}>
                    {ch.syncStatus}
                  </StatusBadge>
                </div>
              </div>
            ))}
          </div>
        </DataCard>

        <CameraPanel
          streamUrl={data?.cameraImageUrl || null}
          title="Inspection Camera Reference"
          subtitle="Visual context for candidate direction"
        />
      </div>

      {/* Leak Event List & Selected Event Detail */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <DataCard
          className="lg:col-span-2"
          title="Leak & Acoustic Anomaly Events"
          subtitle="Select an event to inspect GCC-PHAT localization and pressure evidence"
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#335441] bg-[#F7E5C1] text-[11px] font-extrabold uppercase tracking-wider text-[#335441]">
                <tr>
                  <th className="px-4 py-3">Event / Asset</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Evidence Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#335441]/10">
                {events.map((ev) => {
                  const isSelected = selectedEvent?.id === ev.id;
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => setSelectedId(ev.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#00311e]/70' : 'hover:bg-[#F7E5C1]'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="block font-mono font-bold text-[#335441]">{ev.assetId}</span>
                        <span className="block font-mono text-[10px] font-bold text-[#335441]/60">{ev.id}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] font-medium text-[#335441]/75 whitespace-nowrap">
                        {formatTimestamp(ev.timestamp)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge>{ev.status}</StatusBadge>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#335441]/80 max-w-xs">{ev.evidenceSummary}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataCard>

        <DataCard
          title="Selected Event Detail"
          subtitle={selectedEvent ? `${selectedEvent.id} • ${selectedEvent.assetId}` : 'No event selected'}
        >
          {selectedEvent ? (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#335441]/70">Status</span>
                <StatusBadge>{selectedEvent.status}</StatusBadge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#335441]/70">Location / Asset</span>
                <span className="text-right font-bold text-[#335441]">{selectedEvent.locationRef}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#335441]/70">Candidate Region</span>
                <span className="font-mono font-bold text-[#335441]">{selectedEvent.candidateRegion}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#335441]/70">Acoustic Score</span>
                <span className="font-mono font-extrabold text-[#335441]">
                  {selectedEvent.acousticScore !== null ? selectedEvent.acousticScore.toFixed(2) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center font-bold text-[#335441]/70">
                  Correlation Confidence
                  <TooltipInfo
                    term="Acoustic Confidence"
                    explanation="Normalized GCC-PHAT peak coherence across microphone pairs. Values below 0.50 indicate ambiguous or reverberant conditions."
                  />
                </span>
                <span className="font-mono font-extrabold text-[#335441]">
                  {selectedEvent.correlationConfidence !== null
                    ? `${(selectedEvent.correlationConfidence * 100).toFixed(0)}%`
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#335441]/70">Pressure Decay</span>
                <span className="font-mono font-extrabold text-[#335441]">
                  {selectedEvent.pressureDecayKpaPerMin} kPa/min
                </span>
              </div>

              <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
                <p className="flex items-center gap-1.5 font-bold text-[#335441]">
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                  Localization Notes
                </p>
                <p className="mt-1 text-[11px] font-medium leading-relaxed text-[#335441]/80">
                  {selectedEvent.localizationNote}
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-xl border-2 border-[#335441] bg-[#00311e] p-3 text-[11px] font-medium text-[#fef7e5]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Evidence state: <strong>{selectedEvent.evidenceState}</strong>. Confirm with physical inspection before
                  maintenance sign-off.
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium text-[#335441]/70">Select an event from the table to inspect details.</p>
          )}
        </DataCard>
      </div>
    </div>
  );
}
