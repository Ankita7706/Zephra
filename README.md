# Zephra — Compressed-Air Leak & Energy Monitoring Frontend

**Tagline:** *Detect the invisible. Reduce the waste.*

Zephra is an industrial IoT monitoring dashboard for a low-cost compressed-air leak detection, audible-band acoustic localization (4× INMP441 + GCC-PHAT), pressure-monitoring, and energy-recovery advisory prototype.

> **Prototype & Safety Scope:** Zephra is a research prototype / design-stage system, not a certified industrial safety instrument. It uses audible-band I2S microphones (~60 Hz – 15 kHz, not 40 kHz ultrasonic), a planar array (subject to front/back ambiguity and weak range observability), and a bicycle-tyre pneumatic surrogate with a vented, non-pressure-rated enclosure. It never performs autonomous compressor shutdown.

---

## 1. Installation & Running

### Prerequisites
- Node.js 20+ and npm 10+

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```
Open the URL printed by Vite (typically `http://localhost:5173`).

### Production Build
```bash
npm run build
npm run preview
```

---

## 2. Environment Variables

Copy `.env.example` to `.env` if connecting to a backend service:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_BASE_URL=ws://localhost:8000
```

- When `VITE_API_BASE_URL` is unset or empty, Zephra automatically starts in **Demo Mode** with a visible banner and `Demo Data` / `Illustrative Estimate` badges.
- Never place private credentials, API secrets, or tokens in frontend environment variables.

---

## 3. Demo Mode vs. Backend API Integration

Currently, no backend server exists in this repository, so **all 8 screens run with clearly labelled Demo Data** by default:

| Screen | Route | Current Mode | Service Module |
| --- | --- | --- | --- |
| Overview | `/` | Demo Data + Illustrative Estimates | `src/services/monitoringService.js` |
| Live Monitoring | `/live` | Demo Data (UI-only session toggle) | `src/services/monitoringService.js` |
| Leak Detection | `/leaks` | Demo Data (GCC-PHAT directional cue) | `src/services/leakService.js` |
| Pressure Analysis | `/pressure` | Demo Data (hold test sessions) | `src/services/monitoringService.js` |
| Energy Insights | `/energy` | Interactive calculator + Illustrative Example | `src/services/energyService.js` |
| Maintenance Logs | `/maintenance` | Frontend-only interactive state (not persisted) | `src/services/maintenanceService.js` |
| System Devices | `/devices` | Demo / Offline hardware inventory | `src/services/monitoringService.js` |
| Settings | `/settings` | Local session preferences & API URL | `src/context/AppContext.jsx` |

When `Demo Mode` is turned off in **Settings** and `VITE_API_BASE_URL` is configured, failed API calls surface explicit error states rather than silently falling back to fake data.

---

## 4. Expected Backend API Contracts

When connecting a backend (e.g., FastAPI / Node.js), implement these JSON endpoints:

- `GET /api/monitoring/status`
  - Returns `{ overallState, lastDataReceived, currentPressureKpa, baselinePressureKpa, devicesOnline, devicesTotalConfigured, supportsHardwareControl }`
- `GET /api/monitoring/pressure?range=1h|6h|24h|7d`
  - Returns `{ unit: "kPa", decayRateKpaPerMin, points: [{ timestamp, label, pressureKpa, baselineKpa, annotation }] }`
- `GET /api/monitoring/acoustic`
  - Returns `{ points: [{ timestamp, label, anomalyScore, threshold, classification }] }`
- `GET /api/monitoring/live`
  - Returns `{ connectionState, supportsSessionControl, lastDataReceived, overallState, currentPressureKpa, channels, pressureSeries, cameraStreamUrl }`
- `GET /api/monitoring/channels`
  - Returns `{ channels: [{ id, name, hardware, band, rmsDb, activityLevel, syncStatus, snrLabel, samples }] }`
- `GET /api/activity/recent`
  - Returns `{ items: [{ id, timestamp, type, title, detail, severity }] }`
- `GET /api/leaks`
  - Returns `{ cameraImageUrl, events: [{ id, timestamp, assetId, locationRef, status, severity, acousticScore, correlationConfidence, azimuthDeg, candidateRegion, localizationNote, pressureDecayKpaPerMin, evidenceSummary, evidenceState, estimatedSavingsRange, repairCost, assignedTechnician, notes, retestResult }] }`
- `GET /api/pressure/analysis?range=1h&sessionId=...`
  - Returns `{ currentPressureKpa, baselinePressureKpa, sessions, activeSession, pressureSeries }`
- `GET /api/devices`
  - Returns `{ devices: [{ id, name, category, status, lastSeen, reading, healthMessage, role }] }`
- `GET /api/maintenance/logs` & `PATCH /api/maintenance/logs/:id`
  - `GET` returns `{ logs: [...] }`; `PATCH` accepts `{ status, notes, retestResult }` and returns the updated record.
