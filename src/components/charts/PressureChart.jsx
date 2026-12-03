import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceDot,
} from 'recharts';
import { convertPressureValue } from '../../utils/formatters';
import EmptyState from '../ui/EmptyState';
import LoadingState from '../ui/LoadingState';
import ErrorState from '../ui/ErrorState';

export default function PressureChart({
  data = [],
  unit = 'kPa',
  loading = false,
  error = null,
  onRetry,
  height = 280,
  showAnnotations = true,
}) {
  const chartData = useMemo(
    () =>
      data.map((d) => ({
        ...d,
        pressure: convertPressureValue(d.pressureKpa, unit),
        baseline: convertPressureValue(d.baselineKpa, unit),
      })),
    [data, unit]
  );

  const annotatedPoints = useMemo(
    () => (showAnnotations ? chartData.filter((d) => Boolean(d.annotation)) : []),
    [chartData, showAnnotations]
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

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 12, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d8" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#BAE6FD', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: '#BAE6FD', strokeWidth: 2 }}
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#BAE6FD', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: '#BAE6FD', strokeWidth: 2 }}
            domain={['auto', 'auto']}
            label={{
              value: `Pressure (${unit})`,
              angle: -90,
              position: 'insideLeft',
              style: { fontSize: 11, fill: '#BAE6FD', fontWeight: 700 },
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#335441',
              border: '2px solid #BAE6FD',
              borderRadius: '10px',
              fontSize: '12px',
              color: '#ffffff',
              boxShadow: '4px 4px 0px 0px #BAE6FD',
            }}
            formatter={(val, name) => [`${val} ${unit}`, name]}
            labelFormatter={(label, payload) => {
              const item = payload?.[0]?.payload;
              return item?.annotation ? `${label} — ${item.annotation}` : label;
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px', fontWeight: 700 }} />
          <Line
            type="monotone"
            dataKey="baseline"
            name={`Healthy Baseline (${unit})`}
            stroke="#335441"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="pressure"
            name={`Monitored Pressure (${unit})`}
            stroke="#BAE6FD"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: '#00311e', stroke: '#BAE6FD', strokeWidth: 2 }}
          />
          {annotatedPoints.map((pt) => (
            <ReferenceDot
              key={`${pt.timestamp}-${pt.annotation}`}
              x={pt.label}
              y={pt.pressure}
              r={5}
              fill="#00311e"
              stroke="#BAE6FD"
              strokeWidth={2}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
