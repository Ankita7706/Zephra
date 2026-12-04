import React from 'react';
import { Mic } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

export default function MicrophoneCard({ channel, isDemo = true, hasRealSamples = false }) {
  const bars = channel.samples && channel.samples.length ? channel.samples : [0.2, 0.35, 0.25, 0.4];

  return (
    <div className="rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </div>
          <h3 className="font-display truncate text-sm font-extrabold text-[#00311e]">{channel.name}</h3>
        </div>
        <StatusBadge variant={channel.snrLabel === 'Elevated' ? 'warning' : 'success'}>
          {channel.snrLabel}
        </StatusBadge>
      </div>

      <div className="mt-3 rounded-xl border-2 border-[#335441] bg-[#fef7e5] p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#00311e]">
          <span>{hasRealSamples ? 'Waveform' : `${channel.activityLevel}%`}</span>
          <span className="font-mono">{channel.rmsDb} dBFS</span>
        </div>

        {hasRealSamples ? (
          <div className="flex h-10 items-center gap-1" aria-label={`${channel.name} waveform`}>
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
          <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#335441] bg-white">
            <div
              className={`h-full transition-all ${
                channel.activityLevel > 80 ? 'bg-[#00311e]' : 'bg-[#AAB883]'
              }`}
              style={{ width: `${channel.activityLevel}%` }}
            />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-[#335441]/70">
        <span>{channel.syncStatus}</span>
        <span className="font-mono">{isDemo ? 'Demo' : 'I2S'}</span>
      </div>
    </div>
  );
}
