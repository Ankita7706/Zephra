import React from 'react';
import { Mic } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

export default function MicrophoneCard({ channel, isDemo = true, hasRealSamples = false }) {
  const bars = channel.samples && channel.samples.length ? channel.samples : [0.2, 0.35, 0.25, 0.4];

  return (
    <div className="rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#335441]">{channel.name}</h3>
            <p className="text-[11px] font-medium text-[#335441]/65">
              {channel.hardware} • {channel.band}
            </p>
          </div>
        </div>
        <StatusBadge variant={channel.snrLabel === 'Elevated' ? 'warning' : 'success'}>
          {channel.snrLabel}
        </StatusBadge>
      </div>

      {/* Signal / Activity Visualization */}
      <div className="mt-3.5 rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="font-bold text-[#335441]">
            {hasRealSamples ? 'Audible-Band Waveform' : 'Simulated Activity (Demo)'}
          </span>
          <span className="font-mono font-bold text-[#335441]">{channel.rmsDb} dBFS</span>
        </div>

        {hasRealSamples ? (
          <div className="flex h-12 items-center gap-1" aria-label={`${channel.name} waveform`}>
            {bars.map((v, i) => {
              const pct = Math.min(100, Math.max(12, Math.abs(v) * 100));
              return (
                <div
                  key={i}
                  className="flex-1 rounded-sm border border-[#335441] bg-[#335441]"
                  style={{ height: `${pct}%` }}
                />
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#335441] bg-white">
              <div
                className={`h-full transition-all ${
                  channel.activityLevel > 80 ? 'bg-[#00311e]' : 'bg-[#335441]'
                }`}
                style={{ width: `${channel.activityLevel}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-bold text-[#335441]/70">
              <span>Simulated level: {channel.activityLevel}%</span>
              <span>{isDemo ? 'Demo Data' : channel.syncStatus}</span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-[#335441]/70">
        <span>Sync: {channel.syncStatus}</span>
        <span className="font-mono">I2S</span>
      </div>
    </div>
  );
}
