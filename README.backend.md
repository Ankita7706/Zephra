# Running Zephra against the AirSentry Vision backend

1. Backend (from the AirSentry-Vision repo), allowing the dev origin (JSON list):
   `AIRSENTRY_CORS_ORIGINS='["http://localhost:5173"]' .venv/bin/python -m airsentry.validation --seconds 600 --port 8000 --output artifacts/zephra-demo`
2. Frontend: `cp .env.example .env && npm install && npm run dev`, then open http://localhost:5173 and turn Demo Mode off in Settings (API URL `http://127.0.0.1:8000`).

Mapping lives in `src/services/airsentryAdapter.js`. Backend nulls stay null, `data_source` is shown
(`Simulated` vs `Live`), and microphone sync is reported as the backend states it (`unverified`).
Maintenance edits map to event acknowledge / resolve / dismiss. `Retest pending` and `Verified` are
refused because the backend verifies a repair only with a post-repair flow trial or meter comparison.
Not yet backed by the API: baseline pressure, per-channel RMS/waveforms, WebSocket live updates (polling only).

## Showing a real webcam
The backend serves the camera only in the mode that matches the data source: simulation mode allows only the
synthetic camera, and a real webcam needs hardware mode (`AIRSENTRY_MODE=hardware`,
`AIRSENTRY_CAMERA_MODE=webcam`, `AIRSENTRY_CAMERA_DEVICE=/dev/videoN`).

- The device number is not fixed. Find it with `v4l2-ctl --list-devices` and check the picture with
  `ffmpeg -f v4l2 -i /dev/videoN -frames:v 1 frame.jpg`. On the author's machine `/dev/video4` is the USB webcam.
  The built-in laptop camera (`/dev/video0`) shows a "camera off" icon while its privacy switch is engaged.
  Re-check the number after replugging the camera.
- The image URL is loopback-only (`/api/camera/frame`), so open the site on the same machine as the backend.
- The panel shows the frame only. A direction overlay needs real 4-channel audio, a camera calibration and
  validated microphone sync. The backend refuses simulated audio on a real webcam on purpose.
