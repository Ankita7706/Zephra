import React from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const AXIS = { fontSize: 11, fill: '#335441' };
const frame = (h) => ({ width: '100%', height: h });

export function TrendChart({ data, xKey = 't', lines, height = 240, baseline, band, unit = '', yDomain }) {
  return (
    <div style={frame(height)} role="img" aria-label="trend chart">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#335441" strokeOpacity={0.15} />
          <XAxis dataKey={xKey} tick={AXIS} minTickGap={40} />
          <YAxis tick={AXIS} width={46} domain={yDomain || ['auto', 'auto']} unit={unit} />
          <Tooltip />
          {band && <ReferenceArea y1={band[0]} y2={band[1]} fill="#AAB883" fillOpacity={0.25} />}
          {baseline != null && <ReferenceLine y={baseline} stroke="#00311e" strokeDasharray="5 4" label={{ value: 'baseline', fontSize: 10, fill: '#00311e' }} />}
          {lines.map((l) => (
            <Line key={l.key} dataKey={l.key} name={l.name || l.key} stroke={l.color || '#00311e'} dot={false} strokeWidth={2} isAnimationActive={false} connectNulls={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EnvelopeChart({ bins, height = 180 }) {
  const data = bins.map((b, i) => ({ i, min: b.min, max: b.max }));
  return (
    <div style={frame(height)} role="img" aria-label="waveform">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#335441" strokeOpacity={0.12} />
          <XAxis dataKey="i" hide />
          <YAxis domain={[-1, 1]} tick={AXIS} width={34} />
          <Area dataKey="max" stroke="#00311e" fill="#AAB883" fillOpacity={0.6} isAnimationActive={false} />
          <Area dataKey="min" stroke="#00311e" fill="#AAB883" fillOpacity={0.6} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpectrumChart({ points, height = 220 }) {
  return (
    <div style={frame(height)} role="img" aria-label="spectrum">
      <ResponsiveContainer>
        <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#335441" strokeOpacity={0.15} />
          <XAxis dataKey="hz" type="number" scale="log" domain={[20, 24000]} ticks={[20, 100, 1000, 10000]} tick={AXIS} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
          <YAxis tick={AXIS} width={46} unit=" dB" />
          <Tooltip formatter={(v) => `${Number(v).toFixed(1)} dB`} labelFormatter={(v) => `${Number(v).toFixed(0)} Hz`} />
          <Line dataKey="db" stroke="#00311e" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BandChart({ bands, height = 220 }) {
  const data = bands.map((b) => ({ band: b.band.replace(' Hz', ''), relative: b.relative == null ? null : +(100 * b.relative).toFixed(2) }));
  return (
    <div style={frame(height)} role="img" aria-label="band energy">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#335441" strokeOpacity={0.15} />
          <XAxis dataKey="band" tick={AXIS} />
          <YAxis tick={AXIS} width={40} unit="%" />
          <Tooltip />
          <Bar dataKey="relative" name="relative energy" fill="#335441" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
