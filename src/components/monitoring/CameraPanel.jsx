import React from 'react';
import { CameraOff, Video } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

export default function CameraPanel({ streamUrl = null, title = 'USB Webcam Inspection Feed', subtitle }) {
  return (
    <div className="rounded-2xl border-2 border-[#335441] bg-white p-4 nb-shadow">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-[#335441]" aria-hidden="true" />
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#335441]">{title}</h3>
            {subtitle && <p className="text-[11px] font-medium text-[#335441]/65">{subtitle}</p>}
          </div>
        </div>
        <StatusBadge variant={streamUrl ? 'success' : 'neutral'}>
          {streamUrl ? 'Stream Active' : 'No Camera Stream'}
        </StatusBadge>
      </div>

      {streamUrl ? (
        <div className="overflow-hidden rounded-xl border-2 border-[#335441] bg-[#335441]">
          <img src={streamUrl} alt="Live USB webcam inspection feed" className="h-56 w-full object-cover" />
        </div>
      ) : (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#335441] bg-[#335441] px-4 text-center text-white">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#00311e] text-[#fef7e5]">
            <CameraOff className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="font-display mt-3 text-sm font-extrabold text-white">USB Webcam Not Connected</p>
          <p className="mt-1 max-w-xs text-[11px] font-medium text-[#00311e]">
            No live camera stream is attached to the backend. Connect a USB webcam to overlay candidate acoustic
            regions onto physical fittings.
          </p>
        </div>
      )}
    </div>
  );
}
