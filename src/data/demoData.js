/**
 * Realistic, clearly labelled Demo Mode dataset for Zephra.
 * All values are synthetic/illustrative and must be presented with Demo Data / Illustrative Estimate badges.
 *
 * Technical constraints respected:
 * - INMP441 microphones: audible-band I2S (nominal ~60 Hz – 15 kHz), not ultrasonic.
 * - GCC-PHAT localization: direction/azimuth & candidate region only (planar array has front/back ambiguity & weak range observability).
 * - Prototype testbed: bicycle tyre pneumatic surrogate with vented (non-pressure-rated) transparent enclosure.
 * - No invented validation accuracy percentages.
 */

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

export const DEMO_PLANTS = [
  {
    id: 'plant-demo-01',
    name: 'Demo Plant — Pune Compressor Bay B (Prototype Surrogate)',
    shortName: 'Demo Plant (Bay B)',
    location: 'Pune, MH (Testbed)',
    isDemo: true,
    notes: 'Using bicycle-tyre pneumatic surrogate & benchtop array for hackathon demonstration.',
  },
  {
    id: 'plant-demo-02',
    name: 'Demo Plant — Manifold Line 2 (Simulated)',
    shortName: 'Demo Line 2 (Simulated)',
    location: 'Chennai, TN (Simulated)',
    isDemo: true,
    notes: 'Simulated multi-drop distribution manifold dataset.',
  },
];

export const DEMO_SYSTEM_STATUS = {
  isDemo: true,
  overallState: 'Leak suspected', // One of: Normal | Acoustic anomaly detected | Leak suspected | Leak evidence unconfirmed | Leak confirmed for inspection | Data unavailable
  lastDataReceived: minsAgo(1),
  devicesOnline: 0,
  devicesDemoCount: 6,
  devicesTotalConfigured: 8,
  currentPressureKpa: 284.5,
  baselinePressureKpa: 310.0,
  pressureDecayRateKpaPerMin: -1.85,
  activeLeakAlerts: 3,
  suspectedLeaks: 2,
  confirmedLeaks: 1,
  unconfirmedLeaks: 1,
  repairedLeaks: 2,
  verifiedLeaks: 1,
};

export function generatePressureSeries(range = '1h') {
  const pointsMap = {
    '1h': { count: 24, stepMs: 2.5 * 60 * 1000 },
    '6h': { count: 36, stepMs: 10 * 60 * 1000 },
    '24h': { count: 48, stepMs: 30 * 60 * 1000 },
    '7d': { count: 42, stepMs: 4 * 3600 * 1000 },
  };
  const cfg = pointsMap[range] || pointsMap['1h'];
  const series = [];

  for (let i = cfg.count - 1; i >= 0; i--) {
    const ts = new Date(now - i * cfg.stepMs);
    const progress = (cfg.count - 1 - i) / Math.max(1, cfg.count - 1);
    // Simulate a gentle decay after a valve-closed event around 40% through the window
    const decay = progress > 0.35 ? (progress - 0.35) * 38 : 0;
    const jitter = Math.sin(i * 1.3) * 1.4 + Math.cos(i * 0.7) * 0.8;
    const pressureKpa = Number((310 - decay + jitter).toFixed(1));
    const baselineKpa = Number((310 - (progress > 0.35 ? (progress - 0.35) * 2.5 : 0)).toFixed(1));

    let annotation = null;
    if (i === Math.floor(cfg.count * 0.75)) annotation = 'Valve opened';
    if (i === Math.floor(cfg.count * 0.62)) annotation = 'Valve closed (hold test)';
    if (i === Math.floor(cfg.count * 0.35)) annotation = 'Suspected leak onset';
    if (i === Math.floor(cfg.count * 0.1)) annotation = 'Post-repair retest';

    series.push({
      timestamp: ts.toISOString(),
      label:
        range === '7d'
          ? ts.toLocaleDateString('en-IN', { month: 'short', day: '2-digit' })
          : ts.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      pressureKpa,
      baselineKpa,
      annotation,
    });
  }
  return series;
}

export const DEMO_ACOUSTIC_SERIES = Array.from({ length: 24 }, (_, idx) => {
  const i = 23 - idx;
  const ts = new Date(now - i * 2.5 * 60 * 1000);
  const base = 0.22 + Math.sin(idx * 0.6) * 0.06;
  const spike = idx >= 14 && idx <= 20 ? 0.52 + (idx % 3) * 0.05 : 0;
  const score = Number(Math.min(0.95, Math.max(0.08, base + spike)).toFixed(2));
  let classification = 'Normal';
  if (score >= 0.65) classification = 'Anomalous';
  else if (score >= 0.42) classification = 'Uncertain';

  return {
    timestamp: ts.toISOString(),
    label: ts.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
    anomalyScore: score,
    threshold: 0.6,
    classification,
  };
});

export const DEMO_MIC_CHANNELS = [
  {
    id: 'mic-1',
    name: 'Mic 1 (Top-Left)',
    hardware: 'INMP441 I2S',
    band: '60 Hz – 15 kHz (audible)',
    position: { x: 25, y: 25 },
    rmsDb: -31.4,
    activityLevel: 74,
    syncStatus: 'Synced (Demo)',
    snrLabel: 'Nominal',
    samples: [0.18, 0.42, -0.35, 0.58, -0.49, 0.31, -0.22, 0.64, -0.51, 0.29, -0.14, 0.46],
  },
  {
    id: 'mic-2',
    name: 'Mic 2 (Top-Right)',
    hardware: 'INMP441 I2S',
    band: '60 Hz – 15 kHz (audible)',
    position: { x: 75, y: 25 },
    rmsDb: -26.8,
    activityLevel: 86,
    syncStatus: 'Synced (Demo)',
    snrLabel: 'Elevated',
    samples: [0.32, 0.68, -0.59, 0.74, -0.62, 0.48, -0.41, 0.79, -0.67, 0.52, -0.38, 0.61],
  },
  {
    id: 'mic-3',
    name: 'Mic 3 (Bottom-Left)',
    hardware: 'INMP441 I2S',
    band: '60 Hz – 15 kHz (audible)',
    position: { x: 25, y: 75 },
    rmsDb: -34.2,
    activityLevel: 61,
    syncStatus: 'Synced (Demo)',
    snrLabel: 'Nominal',
    samples: [0.12, 0.28, -0.25, 0.39, -0.31, 0.21, -0.18, 0.42, -0.33, 0.19, -0.11, 0.27],
  },
  {
    id: 'mic-4',
    name: 'Mic 4 (Bottom-Right)',
    hardware: 'INMP441 I2S',
    band: '60 Hz – 15 kHz (audible)',
    position: { x: 75, y: 75 },
    rmsDb: -29.1,
    activityLevel: 79,
    syncStatus: 'Synced (Demo)',
    snrLabel: 'Elevated',
    samples: [0.24, 0.51, -0.44, 0.63, -0.53, 0.38, -0.29, 0.69, -0.58, 0.41, -0.27, 0.49],
  },
];

export const DEMO_LEAK_EVENTS = [
  {
    id: 'LEAK-2026-014',
    timestamp: minsAgo(6),
    assetId: 'TYRE-SURR-VALVE-01',
    locationRef: 'Surrogate Testbed — Upper-Right Fitting',
    status: 'Needs inspection',
    severity: 'high',
    acousticScore: 0.81,
    correlationConfidence: 0.76,
    azimuthDeg: 38,
    candidateRegion: 'Upper-Right Quadrant (30°–50°)',
    localizationNote: 'GCC-PHAT peak consistent across Mic 2 & Mic 4; front/back ambiguity noted for planar array.',
    pressureDecayKpaPerMin: -1.85,
    evidenceSummary: 'Leak evidence consistent: sustained audible-band acoustic elevation + pressure decay during hold.',
    evidenceState: 'Leak evidence consistent',
    estimatedSavingsRange: '₹42,000 – ₹57,600 / yr (Illustrative)',
    repairCost: '₹450 (sealant/fitting)',
    assignedTechnician: 'R. Deshmukh',
    notes: 'Suspected push-fit coupling weep on surrogate manifold. Pending operator visual soap-bubble check.',
    retestResult: null,
  },
  {
    id: 'LEAK-2026-013',
    timestamp: minsAgo(42),
    assetId: 'MANIFOLD-DROP-04',
    locationRef: 'Bay B — Quick-Disconnect Coupler',
    status: 'Under maintenance',
    severity: 'medium',
    acousticScore: 0.69,
    correlationConfidence: 0.64,
    azimuthDeg: 142,
    candidateRegion: 'Lower-Right Quadrant (125°–155°)',
    localizationNote: 'Moderate GCC-PHAT peak; background compressor cycling adds intermittent interference.',
    pressureDecayKpaPerMin: -1.12,
    evidenceSummary: 'Leak evidence consistent: coupler hiss correlates with 1.1 kPa/min pressure drop.',
    evidenceState: 'Leak evidence consistent',
    estimatedSavingsRange: '₹18,000 – ₹28,000 / yr (Illustrative)',
    repairCost: '₹800 (O-ring kit)',
    assignedTechnician: 'A. Kulkarni',
    notes: 'Technician scheduled to replace worn nitrile O-ring during shift changeover.',
    retestResult: null,
  },
  {
    id: 'LEAK-2026-012',
    timestamp: hoursAgo(3),
    assetId: 'REGULATOR-BAY-02',
    locationRef: 'Bay B — Filter-Regulator Bowl',
    status: 'Unconfirmed',
    severity: 'low',
    acousticScore: 0.58,
    correlationConfidence: 0.41,
    azimuthDeg: null,
    candidateRegion: 'Ambiguous / Low Coherence',
    localizationNote: 'Insufficient SNR / high reverberation; GCC-PHAT peak below reliable threshold.',
    pressureDecayKpaPerMin: -0.15,
    evidenceSummary: 'Unconfirmed acoustic anomaly: transient sound spike without accompanying pressure decay.',
    evidenceState: 'Unconfirmed acoustic anomaly',
    estimatedSavingsRange: 'Not estimated (unconfirmed)',
    repairCost: '—',
    assignedTechnician: 'Unassigned',
    notes: 'Likely nearby pneumatic tool exhaust. Requires follow-up during quiet hold window.',
    retestResult: null,
  },
  {
    id: 'LEAK-2026-011',
    timestamp: hoursAgo(9),
    assetId: 'HEADER-VALVE-03',
    locationRef: 'Bay B — Isolation Ball Valve',
    status: 'Retest pending',
    severity: 'medium',
    acousticScore: 0.73,
    correlationConfidence: 0.71,
    azimuthDeg: 215,
    candidateRegion: 'Lower-Left Quadrant (200°–230°)',
    localizationNote: 'Pre-repair GCC-PHAT localized toward lower-left stem packing.',
    pressureDecayKpaPerMin: -1.45,
    evidenceSummary: 'Packing tightened by maintenance; awaiting closed-valve pressure hold retest before verification.',
    evidenceState: 'Leak evidence consistent',
    estimatedSavingsRange: '₹22,000 – ₹34,000 / yr (Illustrative)',
    repairCost: '₹300',
    assignedTechnician: 'R. Deshmukh',
    notes: 'Marked Repaired by technician; awaiting 10-minute closed-valve retest to confirm Verified status.',
    retestResult: null,
  },
  {
    id: 'LEAK-2026-010',
    timestamp: hoursAgo(26),
    assetId: 'HOSE-REEL-01',
    locationRef: 'Assembly Bench — Swivel Joint',
    status: 'Verified',
    severity: 'low',
    acousticScore: 0.19,
    correlationConfidence: 0.18,
    azimuthDeg: 310,
    candidateRegion: 'Upper-Left Quadrant (Resolved)',
    localizationNote: 'Post-repair acoustic floor returned to baseline.',
    pressureDecayKpaPerMin: -0.04,
    evidenceSummary: 'Post-repair retest passed: pressure hold stable (-0.04 kPa/min) and no persistent acoustic peak.',
    evidenceState: 'Normal',
    estimatedSavingsRange: '₹14,500 / yr (Illustrative)',
    repairCost: '₹650',
    assignedTechnician: 'S. Nair',
    notes: 'Swivel joint replaced and verified with closed-valve pressure hold test.',
    retestResult: 'Passed — 10 min hold test within baseline',
  },
];

export const DEMO_RECENT_ACTIVITY = [
  {
    id: 'ACT-101',
    timestamp: minsAgo(6),
    type: 'leak',
    title: 'Suspected leak detected on TYRE-SURR-VALVE-01',
    detail: 'GCC-PHAT candidate 38° (Upper-Right); pressure decay -1.85 kPa/min.',
    severity: 'warning',
  },
  {
    id: 'ACT-102',
    timestamp: minsAgo(18),
    type: 'pressure',
    title: 'Closed-valve pressure hold test started',
    detail: 'Baseline reference 310.0 kPa recorded on rated transducer.',
    severity: 'info',
  },
  {
    id: 'ACT-103',
    timestamp: minsAgo(42),
    type: 'maintenance',
    title: 'MANIFOLD-DROP-04 moved to Under maintenance',
    detail: 'Assigned to A. Kulkarni for O-ring inspection.',
    severity: 'info',
  },
  {
    id: 'ACT-104',
    timestamp: hoursAgo(3),
    type: 'acoustic',
    title: 'Unconfirmed acoustic spike near REGULATOR-BAY-02',
    detail: 'Low GCC-PHAT coherence (0.41) and no abnormal pressure decay.',
    severity: 'neutral',
  },
  {
    id: 'ACT-105',
    timestamp: hoursAgo(9),
    type: 'verification',
    title: 'HEADER-VALVE-03 awaiting post-repair retest',
    detail: 'Repair logged; verification requires pressure hold confirmation.',
    severity: 'warning',
  },
  {
    id: 'ACT-106',
    timestamp: hoursAgo(26),
    type: 'verification',
    title: 'HOSE-REEL-01 repair verified',
    detail: 'Post-repair hold test passed (-0.04 kPa/min).',
    severity: 'success',
  },
];

export const DEMO_DEVICES = [
  {
    id: 'dev-esp32',
    name: 'ESP32 DevKit',
    category: 'Acquisition Controller',
    status: 'Demo',
    lastSeen: minsAgo(1),
    reading: 'I2S DMA @ 32 kHz (Demo)',
    healthMessage: 'Simulated heartbeat active. No physical serial/Wi-Fi telemetry connected.',
    role: 'Primary microcontroller for synchronized 4-channel I2S audio capture and slow sensor polling.',
  },
  {
    id: 'dev-inmp441',
    name: '4× INMP441 Digital Microphones',
    category: 'Acoustic Array',
    status: 'Demo',
    lastSeen: minsAgo(1),
    reading: '4/4 channels active (60 Hz – 15 kHz)',
    healthMessage: 'Audible-band MEMS I2S array in planar square geometry around central camera.',
    role: 'Captures audible-band acoustic emissions for anomaly scoring and GCC-PHAT direction estimation.',
  },
  {
    id: 'dev-webcam',
    name: 'USB Webcam',
    category: 'Visual Inspection',
    status: 'Offline',
    lastSeen: null,
    reading: 'No stream connected',
    healthMessage: 'Connect laptop/edge webcam feed via backend stream endpoint to enable live video.',
    role: 'Provides visual context for mapping candidate acoustic direction onto physical fittings.',
  },
  {
    id: 'dev-pressure',
    name: 'Rated Pressure Transducer',
    category: 'Pressure Sensor',
    status: 'Demo',
    lastSeen: minsAgo(1),
    reading: '284.5 kPa (Demo)',
    healthMessage: 'Simulated pressure hold decay curve active.',
    role: 'Measures pneumatic line/surrogate pressure to corroborate acoustic leak candidates via decay rate.',
  },
  {
    id: 'dev-ads1115',
    name: 'ADS1115 16-bit ADC',
    category: 'Slow Analogue Interface',
    status: 'Demo',
    lastSeen: minsAgo(1),
    reading: '4.12 V rail / Ch0: 2.38 V (Demo)',
    healthMessage: 'Slow analogue inputs only (up to 860 SPS); not used for audio acquisition.',
    role: 'Digitizes slow analogue signals such as the rated pressure transducer and optional gas channel.',
  },
  {
    id: 'dev-ds18b20',
    name: 'DS18B20 Temperature Sensor',
    category: 'Environmental (Optional)',
    status: 'Demo',
    lastSeen: minsAgo(2),
    reading: '29.4 °C (Demo)',
    healthMessage: 'Optional 1-Wire ambient/enclosure temperature reference.',
    role: 'Tracks ambient temperature changes that can affect pressure readings during extended hold tests.',
  },
  {
    id: 'dev-oled',
    name: 'OLED Status Display (0.96" I2C)',
    category: 'Local Display (Optional)',
    status: 'Demo',
    lastSeen: minsAgo(1),
    reading: 'Page: Pressure + Status',
    healthMessage: 'Local benchtop readout inside vented, non-pressure-rated transparent enclosure.',
    role: 'Displays live pressure, Wi-Fi/API state, and alert flag directly on the prototype unit.',
  },
  {
    id: 'dev-mq2',
    name: 'MQ-2 Gas Sensor (Optional)',
    category: 'Separate Gas-Anomaly Channel',
    status: 'Demo',
    lastSeen: minsAgo(2),
    reading: 'Baseline (0.42 V raw)',
    healthMessage: 'Separate gas/smoke anomaly channel only — does NOT detect ordinary compressed-air leaks.',
    role: 'Optional auxiliary sensor for combustible gas or smoke anomalies near compressor equipment.',
  },
];

export const ILLUSTRATIVE_ENERGY_EXAMPLE = {
  loadedPowerKw: 7.5,
  unloadedPowerKw: 0, // Simplified on/off example explicitly assumes unloaded power = 0
  dutyBeforePct: 60,
  dutyAfterPct: 20,
  hoursPerDay: 8,
  daysPerYear: 300,
  tariffInrPerKwh: 8,
  dailyEnergyKwh: 24,
  annualEnergyKwh: 7200,
  annualCostInr: 57600,
};

export const DEMO_PRESSURE_SESSIONS = [
  {
    id: 'sess-hold-01',
    label: 'Session #14 — Surrogate Closed-Valve Hold (Active Demo)',
    date: minsAgo(20),
    decayRateKpaPerMin: -1.85,
    acousticCandidatePresent: true,
    interpretation: 'Leak evidence consistent',
    tempC: 29.4,
  },
  {
    id: 'sess-hold-02',
    label: 'Session #13 — Post-Repair Retest (HOSE-REEL-01)',
    date: hoursAgo(26),
    decayRateKpaPerMin: -0.04,
    acousticCandidatePresent: false,
    interpretation: 'Normal',
    tempC: 28.1,
  },
  {
    id: 'sess-hold-03',
    label: 'Session #12 — Unlocalized Pressure Drop',
    date: hoursAgo(48),
    decayRateKpaPerMin: -0.92,
    acousticCandidatePresent: false,
    interpretation: 'Unlocalized pressure anomaly',
    tempC: 27.6,
  },
];
