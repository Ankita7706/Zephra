import React from 'react';
import { Camera, Mic } from 'lucide-react';

export default function MicrophoneArray({ channels = [] }) {
  const byIndex = (idx, fallback) => channels[idx] || fallback;
  const m1 = byIndex(0, { name: 'Mic 1', rmsDb: '—', snrLabel: 'Nominal' });
  const m2 = byIndex(1, { name: 'Mic 2', rmsDb: '—', snrLabel: 'Elevated' });
  const m3 = byIndex(2, { name: 'Mic 3', rmsDb: '—', snrLabel: 'Nominal' });
  const m4 = byIndex(3, { name: 'Mic 4', rmsDb: '—', snrLabel: 'Nominal' });

  const renderNode = (mic, posClass) => (
    <div
      className={`absolute ${posClass} flex w-28 flex-col items-center rounded-xl border-2 border-[#335441] ${
        mic.snrLabel === 'Elevated' ? 'bg-[#00311e] text-[#fef7e5]' : 'bg-white text-[#335441]'
      } p-2 text-center nb-shadow`}
    >
      <Mic className="h-3.5 w-3.5 text-[#335441]" aria-hidden="true" />
      <span className="font-display mt-0.5 text-[11px] font-extrabold leading-tight">
        {mic.name.split(' ')[0]} {mic.name.split(' ')[1]}
      </span>
      <span className="font-mono text-[10px] font-bold text-[#335441]/75">{mic.rmsDb} dBFS</span>
    </div>
  );

  return (
    <div className="relative mx-auto h-64 w-full max-w-sm rounded-2xl border-2 border-[#335441] bg-[#00311e] p-4 nb-shadow">
      <div className="pointer-events-none absolute inset-12 rounded-xl border-2 border-dashed border-[#335441]/50" />

      {renderNode(m1, 'left-3 top-3')}
      {renderNode(m2, 'right-3 top-3')}
      {renderNode(m3, 'left-3 bottom-3')}
      {renderNode(m4, 'right-3 bottom-3')}

      <div className="absolute left-1/2 top-1/2 flex h-16 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border-2 border-[#335441] bg-[#335441] text-white nb-shadow">
        <Camera className="h-4 w-4 text-[#00311e]" aria-hidden="true" />
        <span className="mt-1 text-[10px] font-bold">USB Camera</span>
      </div>
    </div>
  );
}
