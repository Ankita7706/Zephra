import React, { useEffect, useState } from 'react';
import { CameraOff, Video } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

const OVERLAY_LABEL = {
  synthetic_preview: 'Simulated overlay (synthetic camera)',
  physically_calibrated_estimate: 'Calibrated estimate · mic sync unverified until bench-validated',
};

function useRefreshedUrl(url, intervalMs = 1000) {
  const [src, setSrc] = useState(url ? `${url}?t=${Date.now()}` : null);
  useEffect(() => {
    if (!url) {
      setSrc(null);
      return undefined;
    }
    setSrc(`${url}?t=${Date.now()}`);
    const id = setInterval(() => setSrc(`${url}?t=${Date.now()}`), intervalMs);
    return () => clearInterval(id);
  }, [url, intervalMs]);
  return src;
}

/** Relative azimuth dial. Shown beside the frame, never pinned onto it without a calibrated overlay. */
function AzimuthDial({ direction }) {
  const az = direction?.azimuthDeg;
  const r = 28;
  const rad = ((az ?? 0) * Math.PI) / 180;
  return (
    <div className="flex items-center gap-3 text-[11px] font-medium text-[#335441]">
      <svg width="64" height="64" viewBox="-32 -32 64 64" role="img" aria-label="Relative azimuth dial">
        <circle r={r} fill="none" stroke="#335441" strokeWidth="2" />
        {az != null && (
          <line x1="0" y1="0" x2={r * Math.cos(rad)} y2={-r * Math.sin(rad)} stroke="#c2410c" strokeWidth="3" strokeLinecap="round" />
        )}
      </svg>
      <div>
        <p className="font-display text-xs font-extrabold">
          {az != null ? `Direction ${Math.round(az)}° (relative)` : 'No valid direction'}
        </p>
        <p>
          {direction
            ? `${direction.dataSource === 'simulated' ? 'Simulated' : 'Measured'} · confidence ${
                direction.confidence != null ? direction.confidence.toFixed(2) : 'n/a'
              } · mirror ambiguity`
            : 'Waiting for audio localization'}
        </p>
      </div>
    </div>
  );
}

export default function CameraPanel({ streamUrl = null, camera = null, title = 'USB Webcam Inspection Feed', subtitle }) {
  const imageUrl = camera ? camera.overlayUrl || camera.frameUrl : streamUrl;
  const src = useRefreshedUrl(imageUrl);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [imageUrl]);

  const hasOverlay = Boolean(camera?.overlayUrl);
  const showImage = Boolean(src) && !failed;
  const status = !showImage
    ? 'No Camera Stream'
    : hasOverlay
    ? 'Overlay Active'
    : camera
    ? 'Frame Only · No Overlay'
    : 'Stream Active';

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
        <StatusBadge variant={showImage ? (camera && !hasOverlay ? 'warning' : 'success') : 'neutral'}>{status}</StatusBadge>
      </div>

      {showImage ? (
        <div className="overflow-hidden rounded-xl border-2 border-[#335441] bg-[#335441]">
          <img
            src={src}
            alt={hasOverlay ? 'Camera frame with direction overlay' : 'Live camera frame'}
            className="h-56 w-full object-cover"
            onError={() => setFailed(true)}
          />
        </div>
      ) : (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#335441] bg-[#335441] px-4 text-center text-[#fef7e5]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#AAB883] text-[#00311e]">
            <CameraOff className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="font-display mt-3 text-sm font-extrabold text-[#fef7e5]">No Camera Stream</p>
          <p className="mt-1 max-w-xs text-[11px] font-medium text-[#AAB883]">
            {camera?.reason ? `Backend: ${camera.reason.replace(/_/g, ' ')}.` : 'Connect a USB webcam to overlay candidate regions.'}
          </p>
        </div>
      )}

      {camera && (
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-medium text-[#335441]/80">
            {hasOverlay
              ? OVERLAY_LABEL[camera.overlayStatus] || camera.overlayStatus
              : `No overlay: ${String(camera.overlayStatus).replace(/_/g, ' ')}. The direction is not drawn on the image unless the backend accepts a calibrated camera for this data source.`}
          </p>
          <AzimuthDial direction={camera.direction} />
        </div>
      )}
    </div>
  );
}
