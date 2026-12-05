import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CameraOff, Video } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

const OVERLAY_LABEL = {
  synthetic_preview: 'Simulated overlay (synthetic camera)',
  physically_calibrated_estimate: 'Calibrated estimate · mic sync unverified until bench-validated',
};

/** Loads the next frame as soon as the previous one has rendered (about 5-6 fps on loopback). */
function useFrameLoop(url, active) {
  const [src, setSrc] = useState(null);
  const [errors, setErrors] = useState(0);
  const timer = useRef(null);

  const next = useCallback(
    (delay) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSrc(`${url}?t=${Date.now()}`), delay);
    },
    [url]
  );

  useEffect(() => {
    clearTimeout(timer.current);
    setErrors(0);
    if (!url || !active) {
      setSrc(null);
      return undefined;
    }
    setSrc(`${url}?t=${Date.now()}`);
    return () => clearTimeout(timer.current);
  }, [url, active]);

  return {
    src,
    errors,
    onLoad: () => {
      setErrors(0);
      next(120);
    },
    onError: () => {
      setErrors((n) => n + 1);
      next(1000);
    },
  };
}

const SOURCE_KEY = 'zephra_camera_source';
const BACKEND = 'backend';

/** Browser camera preview (getUserMedia). Local to this browser, no overlay. */
function useBrowserCameras() {
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser cannot access cameras here (needs localhost or HTTPS).');
      return;
    }
    try {
      const probe = await navigator.mediaDevices.getUserMedia({ video: true });
      probe.getTracks().forEach((t) => t.stop());
      const all = await navigator.mediaDevices.enumerateDevices();
      setDevices(all.filter((d) => d.kind === 'videoinput'));
    } catch (err) {
      setError(`Camera access failed: ${err.name}`);
    }
  }, []);

  return { devices, error, refresh };
}

function BrowserVideo({ deviceId, onFail }) {
  const ref = useRef(null);
  useEffect(() => {
    let stream;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { deviceId: { exact: deviceId } }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (ref.current) ref.current.srcObject = s;
      })
      .catch((err) => onFail(err.name === 'NotReadableError' ? 'in use by another program (for example the backend camera)' : err.name));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [deviceId, onFail]);
  return <video ref={ref} autoPlay muted playsInline className="h-56 w-full bg-black object-cover" />;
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

/** Point-temperature tag. One DS18B20 reading at one location: NOT a thermal image and not tied to a position in the frame. */
function TemperatureTag({ thermal }) {
  if (!thermal) return null;
  const has = thermal.current_c != null && thermal.state !== 'stale';
  return (
    <div className="pointer-events-none absolute right-2 top-2 rounded-lg border-2 border-[#335441] bg-[#fef7e5]/95 px-2 py-1 text-[11px] font-extrabold text-[#00311e]" data-testid="temperature-tag">
      {has ? `${thermal.current_c.toFixed(1)} °C` : 'temperature unavailable'}
      {has && thermal.delta_c != null ? ` · ΔT ${thermal.delta_c >= 0 ? '+' : ''}${thermal.delta_c.toFixed(1)}` : ''}
      <span className="block text-[9px] font-bold text-[#335441]/80">DS18B20 point reading, not thermal imaging</span>
    </div>
  );
}

export default function CameraPanel({ streamUrl = null, camera = null, title = 'USB Webcam Inspection Feed', subtitle, thermal = null, hardwareCamera = null, micSync = null }) {
  const backendUrl = camera ? camera.overlayUrl || camera.frameUrl : streamUrl;
  const [source, setSource] = useState(() => {
    try {
      return localStorage.getItem(SOURCE_KEY) || BACKEND;
    } catch {
      return BACKEND;
    }
  });
  const [browserError, setBrowserError] = useState(null);
  const browser = useBrowserCameras();
  const usingBrowser = source !== BACKEND;
  const frames = useFrameLoop(backendUrl, !usingBrowser);

  const choose = (value) => {
    setBrowserError(null);
    setSource(value);
    try {
      localStorage.setItem(SOURCE_KEY, value);
    } catch {
      // ignore storage errors
    }
  };
  const failBrowser = useCallback((msg) => setBrowserError(msg), []);

  const hasOverlay = Boolean(camera?.overlayUrl) && !usingBrowser;
  const backendFailing = frames.errors >= 3;
  const showBackendImage = !usingBrowser && Boolean(frames.src) && !backendFailing;
  const showBrowserVideo = usingBrowser && !browserError;
  const showImage = showBackendImage || showBrowserVideo;
  const status = !showImage
    ? 'No Camera Stream'
    : usingBrowser
    ? 'Browser Preview · No Overlay'
    : hasOverlay
    ? 'Overlay Active'
    : camera
    ? 'Frame Only · No Overlay'
    : 'Stream Active';
  const knownIds = browser.devices.map((d) => d.deviceId);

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
        <StatusBadge variant={showImage ? (hasOverlay ? 'success' : 'warning') : 'neutral'}>{status}</StatusBadge>
      </div>

      <div className="mb-3 flex items-center gap-2">
        <label className="sr-only" htmlFor="camera-source">
          Camera source
        </label>
        <select
          id="camera-source"
          value={source}
          onChange={(e) => choose(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border-2 border-[#335441] bg-[#fef7e5] px-2 py-1.5 text-xs font-bold text-[#335441]"
        >
          <option value={BACKEND}>Backend camera{camera?.source ? ` (${camera.source})` : ''}</option>
          {browser.devices.map((d, i) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || `Browser camera ${i + 1}`}
            </option>
          ))}
          {usingBrowser && !knownIds.includes(source) && <option value={source}>Saved browser camera</option>}
        </select>
        <button
          type="button"
          onClick={browser.refresh}
          className="shrink-0 rounded-lg border-2 border-[#335441] bg-[#AAB883] px-2.5 py-1.5 text-xs font-extrabold text-[#00311e]"
        >
          Detect cameras
        </button>
      </div>
      {browser.error && <p className="mb-2 text-[11px] font-medium text-[#9a3412]">{browser.error}</p>}

      {showBrowserVideo ? (
        <div className="relative overflow-hidden rounded-xl border-2 border-[#335441] bg-[#335441]">
          <BrowserVideo key={source} deviceId={source} onFail={failBrowser} />
          <TemperatureTag thermal={thermal} />
        </div>
      ) : showBackendImage ? (
        <div className="relative overflow-hidden rounded-xl border-2 border-[#335441] bg-[#335441]">
          <TemperatureTag thermal={thermal} />
          <img
            src={frames.src}
            alt={hasOverlay ? 'Camera frame with direction overlay' : 'Live camera frame'}
            className="h-56 w-full object-cover"
            onLoad={frames.onLoad}
            onError={frames.onError}
          />
        </div>
      ) : (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#335441] bg-[#335441] px-4 text-center text-[#fef7e5]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#AAB883] text-[#00311e]">
            <CameraOff className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="font-display mt-3 text-sm font-extrabold text-[#fef7e5]">No Camera Stream</p>
          <p className="mt-1 max-w-xs text-[11px] font-medium text-[#AAB883]">
            {usingBrowser
              ? `This camera is ${browserError}. Pick the backend camera or another device.`
              : camera?.reason
              ? `Backend: ${camera.reason.replace(/_/g, ' ')}.`
              : 'Backend camera unreachable. Check the API URL and that the backend is running.'}
          </p>
        </div>
      )}

      {(hardwareCamera || micSync) && (
        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]" data-testid="camera-status">
          <dt className="font-bold text-[#335441]">Measured FPS</dt>
          <dd>{hardwareCamera?.measured_fps != null ? hardwareCamera.measured_fps : '—'}{hardwareCamera?.requested?.fps ? ` (requested ${hardwareCamera.requested.fps})` : ''}</dd>
          <dt className="font-bold text-[#335441]">Frame size</dt>
          <dd>{hardwareCamera?.actual ? `${hardwareCamera.actual.width}×${hardwareCamera.actual.height}` : '—'}</dd>
          <dt className="font-bold text-[#335441]">Camera calibration</dt>
          <dd>{hardwareCamera?.calibration?.status || '—'}</dd>
          <dt className="font-bold text-[#335441]">Microphone sync</dt>
          <dd>{micSync || 'unverified'}</dd>
        </dl>
      )}

      {camera && (
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-medium text-[#335441]/80">
            {usingBrowser
              ? 'Live video from this browser. No direction overlay on a browser camera; the backend camera is the one used for localization.'
              : hasOverlay
              ? OVERLAY_LABEL[camera.overlayStatus] || camera.overlayStatus
              : `No overlay: ${String(camera.overlayStatus).replace(/_/g, ' ')}. The direction is not drawn on the image unless the backend accepts a calibrated camera for this data source.`}
          </p>
          <AzimuthDial direction={camera.direction} />
        </div>
      )}
    </div>
  );
}
