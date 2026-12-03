import React from 'react';
import { AlertTriangle, Compass } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

/**
 * 2D GCC-PHAT Direction / Candidate Region Plane (Neo-Brutalist flat solid fills, zero gradients).
 */
export default function LocalizationHeatmap({ selectedEvent }) {
  const azimuth = selectedEvent?.azimuthDeg;
  const confidence = selectedEvent?.correlationConfidence;
  const isAmbiguous = azimuth === null || azimuth === undefined || (confidence !== undefined && confidence < 0.5);

  const rad = ((azimuth ?? 0) - 90) * (Math.PI / 180);
  const radiusPct = 30;
  const cx = 50 + Math.cos(rad) * radiusPct;
  const cy = 50 + Math.sin(rad) * radiusPct;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#335441]">
          <Compass className="h-4 w-4 text-[#335441]" aria-hidden="true" />
          <span>GCC-PHAT Direction / Candidate Region (2D Planar)</span>
        </div>
        <StatusBadge variant={isAmbiguous ? 'warning' : 'info'}>
          {isAmbiguous ? 'Ambiguous / Low Coherence' : selectedEvent?.candidateRegion || 'Candidate Region'}
        </StatusBadge>
      </div>

      <div className="relative mx-auto h-64 w-full max-w-sm overflow-hidden rounded-2xl border-2 border-[#335441] bg-[#335441] nb-shadow">
        <svg viewBox="0 0 100 100" className="h-full w-full" role="img" aria-label="2D GCC-PHAT localization plane">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#335441" strokeWidth="1" />
          <circle cx="50" cy="50" r="28" fill="none" stroke="#335441" strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="50" cy="50" r="14" fill="none" stroke="#335441" strokeWidth="1" />
          <line x1="50" y1="4" x2="50" y2="96" stroke="#335441" strokeWidth="1" />
          <line x1="4" y1="50" x2="96" y2="50" stroke="#335441" strokeWidth="1" />

          {!isAmbiguous && (
            <>
              <line
                x1="50"
                y1="50"
                x2={cx}
                y2={cy}
                stroke="#00311e"
                strokeWidth="1.5"
                strokeDasharray="2.5 2.5"
              />
              {/* Flat Neo-Brutalist candidate region rings (no gradients) */}
              <circle cx={cx} cy={cy} r="17" fill="#00311e" fillOpacity="0.28" stroke="#00311e" strokeWidth="1" />
              <circle cx={cx} cy={cy} r="10" fill="#00311e" fillOpacity="0.45" stroke="#00311e" strokeWidth="1.2" />
              <circle cx={cx} cy={cy} r="3.2" fill="#00311e" stroke="#BAE6FD" strokeWidth="1.2" />
            </>
          )}

          {/* Center array marker */}
          <rect x="47" y="47" width="6" height="6" rx="1" fill="#00311e" stroke="#BAE6FD" strokeWidth="1" />
        </svg>

        <div className="pointer-events-none absolute left-2.5 top-2 text-[10px] font-mono font-bold text-[#00311e]">0°</div>
        <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-[#00311e]">90°</div>
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono font-bold text-[#00311e]">180°</div>
        <div className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-[#00311e]">270°</div>
      </div>

      {isAmbiguous ? (
        <div className="flex items-start gap-2 rounded-xl border-2 border-[#335441] bg-[#00311e] p-3 text-xs text-[#335441]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#335441]" aria-hidden="true" />
          <div>
            <p className="font-extrabold">Localization Ambiguous or Insufficient Signal Quality</p>
            <p className="mt-0.5 text-[11px] font-medium">
              {selectedEvent?.localizationNote ||
                'GCC-PHAT coherence is too low to isolate a reliable direction. Sound anomaly alone is not proof of an air leak.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3 text-[11px] font-medium text-[#335441]">
          <span className="font-extrabold">Planar Array Interpretation:</span> Estimates relative arrival-time
          differences (TDOA) to infer a likely direction (~{azimuth}°). Planar geometry has front/back ambiguity and
          weak range observability — use as a directional cue, not exact 3D coordinates.
        </div>
      )}
    </div>
  );
}
