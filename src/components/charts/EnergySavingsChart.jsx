import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatCurrencyINR } from '../../utils/formatters';
import EmptyState from '../ui/EmptyState';

export default function EnergySavingsChart({ data = [], height = 270 }) {
  if (!data.length) {
    return (
      <EmptyState
        title="No scenario data"
        description="Enter compressor power and operating hours to view estimated avoided-duty scenarios."
      />
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 18, left: 6, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d4d4d8" />
          <XAxis
            dataKey="avoidedDutyLabel"
            tick={{ fontSize: 11, fill: '#BAE6FD', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: '#BAE6FD', strokeWidth: 2 }}
            label={{
              value: 'Avoided Loaded Duty Cycle (%)',
              position: 'insideBottom',
              offset: -4,
              style: { fontSize: 11, fill: '#BAE6FD', fontWeight: 700 },
            }}
          />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11, fill: '#BAE6FD', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: '#BAE6FD', strokeWidth: 2 }}
            label={{
              value: 'Est. Energy (kWh/yr)',
              angle: -90,
              position: 'insideLeft',
              style: { fontSize: 11, fill: '#BAE6FD', fontWeight: 700 },
            }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 11, fill: '#BAE6FD', fontWeight: 600 }}
            tickLine={false}
            axisLine={{ stroke: '#BAE6FD', strokeWidth: 2 }}
            tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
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
            formatter={(value, name) =>
              name.includes('Cost') ? [formatCurrencyINR(value), name] : [`${value.toLocaleString('en-IN')} kWh/yr`, name]
            }
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px', fontWeight: 700 }} />
          <Bar
            yAxisId="left"
            dataKey="annualEnergyKwh"
            name="Est. Avoided Energy (kWh/yr)"
            fill="#335441"
            stroke="#BAE6FD"
            strokeWidth={1.5}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            yAxisId="right"
            dataKey="annualCostInr"
            name="Est. Cost Opportunity (₹/yr)"
            fill="#00311e"
            stroke="#BAE6FD"
            strokeWidth={1.5}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
