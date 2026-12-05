# Running Zephra against the AirSentry Vision backend

1. Backend (from the AirSentry-Vision repo), allowing the dev origin (JSON list):
   `AIRSENTRY_CORS_ORIGINS='["http://localhost:5173"]' .venv/bin/python -m airsentry.validation --seconds 600 --port 8000 --output artifacts/zephra-demo`
2. Frontend: `cp .env.example .env && npm install && npm run dev`, then open http://localhost:5173 and turn Demo Mode off in Settings (API URL `http://127.0.0.1:8000`).

Mapping lives in `src/services/airsentryAdapter.js`. Backend nulls stay null, `data_source` is shown
(`Simulated` vs `Live`), and microphone sync is reported as the backend states it (`unverified`).
Maintenance edits map to event acknowledge / resolve / dismiss. `Retest pending` and `Verified` are
refused because the backend verifies a repair only with a post-repair flow trial or meter comparison.
Not yet backed by the API: baseline pressure, per-channel RMS/waveforms, WebSocket live updates (polling only).
