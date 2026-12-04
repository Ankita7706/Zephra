import React, { useMemo, useState } from 'react';
import { convertPressureValue } from '../../utils/formatters';
import EmptyState from '../ui/EmptyState';
import LoadingState from '../ui/LoadingState';
import ErrorState from '../ui/ErrorState';

/**
 * Crisp SVG pressure decay chart matching the Pressure Leakage Visualizer style.
 */
export default function PressureChart({
  data = [],
  unit = 'kPa',
  loading = false,
  error = null,
  onRetry,
  height = 250,
  showAnnotations = true,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const chartData = useMemo(
    () =>
      data.map((d) => ({
        ...d,
        pressure: convertPressureValue(d.pressureKpa, unit),
        baseline: convertPressureValue(d.baselineKpa, unit),
      })),
    [data, unit]
  );

  if (loading) return <LoadingState message="Loading pressure series..." />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!chartData.length) {
    return (
      <EmptyState
        title="No pressure readings"
        description="Pressure transducer readings will appear here once a monitoring session or demo feed is active."
      />
    );
  }

  const W = 580;
  const H = Math.max(230, height);
  const L = 54;
  const B = 30;
  const T = 26;
  const Rr = 26;

  const allVals = chartData.flatMap((d) => [d.pressure, d.baseline]).filter((v) => v !== null && v !== undefined);
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const pad = Math.max((maxVal - minVal) * 0.15, 0.5);
  const yMin = minVal - pad;
  const yMax = maxVal + pad;

  const x = (i) => L + (i / Math.max(1, chartData.length - 1)) * (W - L - Rr);
  const y = (v) => T + (1 - (v - yMin) / Math.max(0.001, yMax - yMin)) * (H - T - B);

  const pressurePath = chartData
    .map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.pressure).toFixed(1)}`)
    .join('');
  const baselinePath = chartData
    .map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.baseline).toFixed(1)}`)
    .join('');

  const activeIdx = hoverIdx !== null ? Math.min(chartData.length - 1, Math.max(0, hoverIdx)) : chartData.length - 1;
  const activePt = chartData[activeIdx];
  const yFracs = [0, 0.25, 0.5, 0.75, 1];
  const xIdxs = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * (chartData.length - 1)));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#00311e]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-[#00311e]" />
            Monitored ({unit})
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#335441]">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#AAB883]" />
            Baseline ({unit})
          </span>
        </div>
        <span className="font-mono">
          {activePt.label}: {activePt.pressure} {unit}
          {activePt.annotation ? ` • ${activePt.annotation}` : ''}
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[400px] select-none"
          role="img"
          aria-label={`Pressure trend in ${unit}`}
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * W;
            const frac = (relX - L) / Math.max(1, W - L - Rr);
            const idx = Math.round(Math.min(1, Math.max(0, frac)) * (chartData.length - 1));
            setHoverIdx(idx);
          }}
        >
          {yFracs.map((f) => {
            const val = yMin + f * (yMax - yMin);
            const py = y(val);
            return (
              <g key={f}>
                <line x1={L} x2={W - Rr} y1={py} y2={py} stroke="#d4d4d8" strokeDasharray="3 3" />
                <text x={L - 6} y={py + 4} textAnchor="end" fill="#335441" fontSize={10.5} fontWeight={700}>
                  {unit === 'bar' ? val.toFixed(2) : val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {xIdxs.map((idx, i) => (
            <text
              key={`${idx}-${i}`}
              x={x(idx)}
              y={H - 8}
              textAnchor="middle"
              fill="#335441"
              fontSize={10.5}
              fontWeight={700}
            >
              {chartData[idx]?.label}
            </text>
          ))}

          <text x={L} y={13} fill="#00311e" fontSize={10.5} fontWeight={700}>
            {unit}
          </text>

          <path d={baselinePath} fill="none" stroke="#AAB883" strokeWidth={2} strokeDasharray="5 4" />
          <path d={pressurePath} fill="none" stroke="#00311e" strokeWidth={2.5} />

          {showAnnotations &&
            chartData.map((d, i) =>
              d.annotation ? (
                <circle
                  key={`${d.timestamp}-${d.annotation}`}
                  cx={x(i)}
                  cy={y(d.pressure)}
                  r={4.5}
                  fill="#fef7e5"
                  stroke="#00311e"
                  strokeWidth={2}
                />
              ) : null
            )}

          <line
            x1={x(activeIdx)}
            x2={x(activeIdx)}
            y1={T}
            y2={H - B}
            stroke="#335441"
            strokeOpacity={0.45}
            strokeDasharray="4 3"
          />
          <circle
            cx={x(activeIdx)}
            cy={y(activePt.pressure)}
            r={5}
            fill="#AAB883"
            stroke="#00311e"
            strokeWidth={2}
          />
        </svg>
      </div>
    </div>
  );
}
