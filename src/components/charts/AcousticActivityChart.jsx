import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import EmptyState from '../ui/EmptyState';
import LoadingState from '../ui/LoadingState';
import ErrorState from '../ui/ErrorState';

export default function AcousticActivityChart({
  data = [],
  loading = false,
  error = null,
  onRetry,
  height = 250,
}) {
  if (loading) return <LoadingState message="Loading acoustic activity..." />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!data.length) {
    return (
      <EmptyState
        title="No acoustic activity data"
        description="Audible-band INMP441 acoustic anomaly scores will appear here when telemetry is available."
      />
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 16, left: 10, bottom: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d8" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#00311e', fontWeight: 700 }}
            tickLine={false}
            axisLine={{ stroke: '#335441', strokeWidth: 2 }}
            minTickGap={20}
          />
          <YAxis
            domain={[0, 1]}
            tick={{ fontSize: 11, fill: '#00311e', fontWeight: 700 }}
            tickLine={false}
            axisLine={{ stroke: '#335441', strokeWidth: 2 }}
            label={{
              value: 'Anomaly Score (0–1)',
              angle: -90,
              position: 'insideLeft',
              style: { fontSize: 11, fill: '#00311e', fontWeight: 700, textAnchor: 'middle' },
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#00311e',
              border: '2px solid #335441',
              borderRadius: '10px',
              fontSize: '12px',
              color: '#fef7e5',
              boxShadow: '4px 4px 0px 0px #335441',
            }}
            formatter={(value, name) => [value, name]}
            labelFormatter={(label, payload) => {
              const cls = payload?.[0]?.payload?.classification;
              return cls ? `${label} (${cls})` : label;
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px', fontWeight: 700, color: '#00311e' }} />
          <ReferenceLine
            y={0.6}
            stroke="#335441"
            strokeDasharray="4 4"
            strokeWidth={2}
            label={{ value: 'Threshold (0.60)', position: 'insideTopRight', fill: '#00311e', fontSize: 11, fontWeight: 800 }}
          />
          <Area
            type="monotone"
            dataKey="anomalyScore"
            name="Audible-Band Anomaly Score"
            stroke="#00311e"
            strokeWidth={2.5}
            fill="#AAB883"
            fillOpacity={0.65}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
