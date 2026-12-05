/**
 * Adapter between the AirSentry Vision backend (FastAPI) and the Zephra UI contracts.
 *
 * Rules kept from the backend contract:
 *  - nulls and unavailable readings stay null (never replaced with fake values)
 *  - data_source (measured | simulated) is carried through as `dataSource`
 *  - automatic leak state stays separate from operator verification
 *  - direction is relative; microphone sync is reported exactly as the backend states it
 */
import { ApiError, apiRequest } from './api';

const OPERATOR_ACTOR = 'zephra-operator';

const RANGE_MS = { '1h': 3600e3, '6h': 6 * 3600e3, '24h': 24 * 3600e3, '7d': 7 * 24 * 3600e3 };

const FUSION_LABEL = {
  normal: 'Normal',
  background_noise: 'Normal',
  suspected_leak: 'Leak suspected',
  corroborated_leak: 'Leak evidence consistent',
  pressure_anomaly: 'Acoustic anomaly detected',
  unknown: 'Data unavailable',
  sensor_unavailable: 'Data unavailable',
};

const SEVERITY = { high: 'high', warning: 'medium', info: 'low' };

export function eventStatusLabel(ev) {
  if (ev.verification === 'dismissed') return 'Unconfirmed';
  if (ev.repair_status === 'repaired') return 'Repaired';
  if (ev.acknowledged_at) return 'Under maintenance';
  return 'Needs inspection';
}

function quadrant(az) {
  if (az == null) return 'Ambiguous / No localization';
  const a = ((az % 360) + 360) % 360;
  const names = ['Right', 'Upper-Right', 'Upper', 'Upper-Left', 'Left', 'Lower-Left', 'Lower', 'Lower-Right'];
  return `${names[Math.round(a / 45) % 8]} sector (${Math.round(a)}°, relative)`;
}

function shortTime(iso) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function slopePerMin(points) {
  const pts = points.filter((p) => p.pressureKpa != null);
  if (pts.length < 3) return null;
  const t0 = new Date(pts[0].timestamp).getTime();
  const xs = pts.map((p) => (new Date(p.timestamp).getTime() - t0) / 60000);
  const ys = pts.map((p) => p.pressureKpa);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (den === 0) return null;
  const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
  return Number((num / den).toFixed(2));
}

export function mapEvent(ev, energyByEvent = {}) {
  const ev_inf = ev.latest_evidence?.inference;
  const loc = ev.latest_evidence?.fusion?.localization || ev.latest_evidence?.localization;
  const az = loc?.peak?.azimuth_deg ?? null;
  const decay = ev_inf?.sensor?.pressure_decay_kpa_s;
  const energy = energyByEvent[ev.id];
  return {
    id: String(ev.id),
    backendId: ev.id,
    version: ev.version,
    timestamp: ev.started_at,
    assetId: ev.device_id,
    locationRef: `Device ${ev.device_id}`,
    status: eventStatusLabel(ev),
    severity: SEVERITY[ev.severity] || 'low',
    acousticScore: ev_inf?.acoustic?.probabilities?.leakage ?? null,
    correlationConfidence: loc?.confidence ?? null,
    azimuthDeg: az,
    candidateRegion: quadrant(az),
    localizationNote: loc
      ? 'Relative GCC-PHAT direction. Planar array: mirror (front/back) ambiguity and no range estimate.'
      : 'No valid localization for this event.',
    pressureDecayKpaPerMin: decay == null ? null : Number((-decay * 60).toFixed(2)),
    evidenceSummary: (ev.latest_evidence?.fusion?.explanation || []).join(' ') || `Detection: ${ev.detection_status}`,
    evidenceState: FUSION_LABEL[ev.detection_status] || ev.detection_status,
    estimatedSavingsRange: energy || 'Not estimated',
    repairCost: '—',
    assignedTechnician: ev.acknowledged_by || 'Unassigned',
    notes: '',
    retestResult: null,
    verification: ev.verification,
    dataSource: ev.data_source,
  };
}

async function fetchEnergyByEvent(baseUrl) {
  try {
    const maint = await apiRequest('/api/energy/recommendations', { baseUrl });
    const out = {};
    for (const rec of maint?.items || []) {
      const line = (rec.evidence || []).find((e) => /lower annual savings/i.test(e));
      if (line) out[rec.event_id] = `${line.replace(/^.*?: /, '')} (${(rec.evidence.find((e) => /provenance/i.test(e)) || '').replace(/.*: /, '') || 'estimate'})`;
    }
    return out;
  } catch {
    return {};
  }
}

export async function loadEvents(baseUrl) {
  const [page, energy] = await Promise.all([
    apiRequest('/api/events?limit=50', { baseUrl }),
    fetchEnergyByEvent(baseUrl),
  ]);
  return (page?.items || []).map((e) => mapEvent(e, energy));
}

async function loadPressurePoints(baseUrl, range) {
  const hist = await apiRequest('/api/telemetry/history?limit=500', { baseUrl });
  const cutoff = Date.now() - (RANGE_MS[range] || RANGE_MS['1h']);
  return (hist?.items || [])
    .filter((r) => new Date(r.timestamp).getTime() >= cutoff)
    .map((r) => ({
      timestamp: r.timestamp,
      label: shortTime(r.timestamp),
      pressureKpa: r.readings?.gauge_pressure_kpa ?? null,
      baselineKpa: null,
      annotation: null,
      dataSource: r.data_source,
    }))
    .reverse();
}

function mapAcoustic(history) {
  return (history?.items || [])
    .map((r) => {
      const p = r.acoustic?.status === 'ok' ? r.acoustic.probabilities?.leakage ?? null : null;
      return {
        timestamp: r.processed_at,
        label: shortTime(r.processed_at),
        anomalyScore: p == null ? null : Number(p.toFixed(3)),
        threshold: null,
        classification: p == null ? 'Unavailable' : r.acoustic.prediction === 'leakage' ? 'Anomalous' : 'Normal',
      };
    })
    .reverse();
}

function overallState(system, fusion) {
  if (!system || system.status !== 'ready') return 'Data unavailable';
  return FUSION_LABEL[fusion?.state] || 'Normal';
}

export async function loadOverview(baseUrl, range) {
  const [system, fusion, points, inference, events, alerts] = await Promise.all([
    apiRequest('/api/system/status', { baseUrl }),
    apiRequest('/api/fusion/latest', { baseUrl }).catch(() => null),
    loadPressurePoints(baseUrl, range),
    apiRequest('/api/inference/history?limit=100', { baseUrl }).catch(() => ({ items: [] })),
    apiRequest('/api/events?limit=50', { baseUrl }).catch(() => ({ items: [] })),
    apiRequest('/api/alerts?limit=10', { baseUrl }).catch(() => ({ items: [] })),
  ]);
  const evs = events.items || [];
  const latest = points[points.length - 1];
  const devices = system.devices || [];
  return {
    isDemo: false,
    dataSource: system.data_source,
    supportsHardwareControl: false,
    status: {
      overallState: overallState(system, fusion),
      lastDataReceived: devices.map((d) => d.last_seen_at).filter(Boolean).sort().pop() || null,
      devicesOnline: devices.filter((d) => d.connection_status === 'online').length,
      devicesDemoCount: 0,
      devicesTotalConfigured: devices.length,
      currentPressureKpa: latest?.pressureKpa ?? null,
      baselinePressureKpa: null,
      pressureDecayRateKpaPerMin: slopePerMin(points),
      activeLeakAlerts: (alerts.items || []).filter((a) => a.active).length,
      suspectedLeaks: evs.filter((e) => e.detection_status === 'suspected_leak' && !e.ended_at).length,
      confirmedLeaks: evs.filter((e) => e.verification === 'confirmed').length,
      unconfirmedLeaks: evs.filter((e) => e.verification === 'dismissed').length,
      repairedLeaks: evs.filter((e) => e.repair_status === 'repaired').length,
      verifiedLeaks: evs.filter((e) => e.verification === 'confirmed' && e.repair_status === 'repaired').length,
    },
    pressureSeries: points,
    acousticSeries: mapAcoustic(inference),
    recentActivity: (alerts.items || []).map((a) => ({
      id: `ALERT-${a.id}`,
      timestamp: a.started_at,
      type: 'leak',
      title: a.category.replace(/_/g, ' '),
      detail: a.description,
      severity: a.severity === 'high' ? 'warning' : a.severity === 'warning' ? 'warning' : 'info',
    })),
  };
}

/** Camera + localization state for the live overlay. Never fabricates an overlay. */
export async function loadCamera(baseUrl) {
  const [cam, loc, latest] = await Promise.all([
    apiRequest('/api/camera/status', { baseUrl }).catch(() => null),
    apiRequest('/api/localization/status', { baseUrl }).catch(() => null),
    apiRequest('/api/localization/latest', { baseUrl }).catch(() => null),
  ]);
  const streaming = cam?.status === 'streaming';
  const overlayOk = ['synthetic_preview', 'physically_calibrated_estimate'].includes(loc?.overlay_status);
  return {
    state: cam?.status || 'unavailable',
    reason: cam?.reason || null,
    source: cam?.source || null,
    frameUrl: streaming ? `${baseUrl}/api/camera/frame` : null,
    overlayUrl: streaming && overlayOk ? `${baseUrl}/api/localization/heatmap` : null,
    overlayStatus: loc?.overlay_status || 'unavailable',
    synchronization: loc?.synchronization || 'unverified',
    direction: latest?.valid
      ? {
          azimuthDeg: latest.peak?.azimuth_deg ?? null,
          elevationDeg: latest.peak?.elevation_deg ?? null,
          confidence: latest.confidence ?? null,
          dataSource: latest.data_source,
        }
      : null,
  };
}

/** Live model output. Unavailable states are reported with their reasons, never filled in. */
export async function loadModelOutput(baseUrl) {
  const [status, ml, inference, fusion] = await Promise.all([
    apiRequest('/api/inference/status', { baseUrl }).catch(() => null),
    apiRequest('/api/ml/status', { baseUrl }).catch(() => null),
    apiRequest('/api/inference/latest', { baseUrl }).catch(() => null),
    apiRequest('/api/fusion/latest', { baseUrl }).catch(() => null),
  ]);
  const acousticModel = status?.models?.acoustic;
  const sensorModel = status?.models?.anomaly;
  let unavailable = null;
  if (!status) unavailable = 'Backend inference status unreachable.';
  else if (!status.enabled) {
    unavailable =
      status.data_source === 'measured'
        ? 'Model inference is off. A measured source needs an explicit measured model (measured-data training is not done) and verified four-microphone synchronization.'
        : 'Model inference is disabled in this backend run.';
  } else if (!inference) unavailable = 'Waiting for the first inference window (needs audio and sensor telemetry).';
  const ac = inference?.acoustic;
  const se = inference?.sensor;
  return {
    dataSource: status?.data_source || null,
    experimental: status?.experimental ?? true,
    running: Boolean(status?.running),
    unavailable,
    productionValidated: Boolean(ml?.production_validated),
    modelDatasetSource: ml?.dataset_source || null,
    acousticModel: acousticModel ? { loaded: acousticModel.loaded, version: acousticModel.version } : null,
    sensorModel: sensorModel ? { loaded: sensorModel.loaded, version: sensorModel.version } : null,
    processedAt: inference?.processed_at || null,
    processingMs: inference?.processing_ms ?? null,
    acoustic: ac
      ? {
          status: ac.status,
          reason: ac.reason,
          prediction: ac.prediction,
          confidence: ac.confidence,
          probabilities: ac.probabilities || {},
        }
      : null,
    sensor: se
      ? { status: se.status, reason: se.reason, score: se.score, threshold: se.threshold, anomaly: se.anomaly }
      : null,
    fusion: fusion
      ? {
          state: fusion.state,
          label: FUSION_LABEL[fusion.state] || fusion.state,
          evidenceScore: fusion.evidence_score,
          windows: fusion.consecutive_windows,
          alignedPressure: fusion.aligned_pressure,
          explanation: fusion.explanation || [],
          eventId: fusion.event_id ?? null,
        }
      : null,
  };
}

export async function loadLive(baseUrl) {
  const [system, points, camera] = await Promise.all([
    apiRequest('/api/system/status', { baseUrl }),
    loadPressurePoints(baseUrl, '1h'),
    loadCamera(baseUrl),
  ]);
  const audio = system.audio || {};
  const stream = (audio.streams || [])[0];
  const order = audio.channel_order || ['MIC1', 'MIC2', 'MIC3', 'MIC4'];
  const pos = [{ x: 25, y: 25 }, { x: 75, y: 25 }, { x: 25, y: 75 }, { x: 75, y: 75 }];
  const channels = order.map((name, i) => ({
    id: `mic-${i + 1}`,
    name: `${name} (${audio.data_source || 'unknown'})`,
    hardware: 'INMP441 I2S',
    band: '60 Hz – 15 kHz (audible)',
    position: pos[i] || { x: 50, y: 50 },
    rmsDb: null,
    activityLevel: null,
    syncStatus: `Mic sync ${audio.physical_mic_sync || 'unverified'}`,
    snrLabel: stream ? `clipped frames: ${stream.clipped_frames_per_channel?.[i] ?? 'n/a'}` : 'No stream',
    samples: [],
  }));
  const last = points[points.length - 1];
  return {
    isDemo: false,
    dataSource: system.data_source,
    supportsSessionControl: false,
    connectionState: audio.status === 'receiving' ? 'Online' : `Audio ${audio.status || 'unavailable'}`,
    lastDataReceived: stream?.last_received_at || null,
    overallState: overallState(system, null),
    currentPressureKpa: last?.pressureKpa ?? null,
    channels,
    pressureSeries: points,
    cameraStreamUrl: camera.overlayUrl || camera.frameUrl,
    camera,
  };
}

export async function loadLeakDetection(baseUrl) {
  const [events, live] = await Promise.all([loadEvents(baseUrl), loadLive(baseUrl)]);
  return {
    isDemo: false,
    dataSource: live.dataSource,
    events,
    channels: live.channels,
    cameraImageUrl: live.cameraStreamUrl,
    camera: live.camera,
  };
}

export async function loadPressureAnalysis(baseUrl, range) {
  const [points, events, inference] = await Promise.all([
    loadPressurePoints(baseUrl, range),
    apiRequest('/api/events?limit=20', { baseUrl }).catch(() => ({ items: [] })),
    apiRequest('/api/inference/latest', { baseUrl }).catch(() => null),
  ]);
  const last = points[points.length - 1];
  const open = (events.items || []).find((e) => !e.ended_at);
  const sensor = inference?.sensor;
  const session = {
    id: 'live-window',
    label: `Live window (${range}, ${points.length} samples)`,
    date: last?.timestamp || new Date().toISOString(),
    decayRateKpaPerMin: slopePerMin(points),
    acousticCandidatePresent: Boolean(open),
    interpretation: open ? FUSION_LABEL[open.detection_status] : 'Normal',
  };
  return {
    isDemo: false,
    dataSource: last ? points[points.length - 1].dataSource : null,
    currentPressureKpa: last?.pressureKpa ?? null,
    baselinePressureKpa: null,
    sessions: [session],
    activeSession: session,
    pressureSeries: points,
    sensorModel: sensor || null,
  };
}

export async function loadDevices(baseUrl) {
  const system = await apiRequest('/api/system/status', { baseUrl });
  const out = (system.devices || []).map((d) => ({
    id: d.device_id,
    name: d.device_id,
    category: `Sensor node (${d.data_source})`,
    status: d.connection_status === 'online' ? 'Online' : 'Offline',
    lastSeen: d.last_seen_at,
    reading: `boot ${String(d.active_boot_id || '').slice(0, 8)} · seq ${d.last_sequence_number ?? '—'}`,
    healthMessage: `Sensor quality: ${Object.entries(d.sensors?.quality_counts || {}).map(([k, v]) => `${k} ${v}`).join(', ') || 'unavailable'}`,
    role: 'Slow sensor telemetry source.',
  }));
  const a = system.audio;
  if (a) {
    out.push({
      id: 'audio-array',
      name: '4× INMP441 acoustic array',
      category: 'Acoustic Array',
      status: a.status === 'receiving' ? 'Online' : 'Offline',
      lastSeen: a.streams?.[0]?.last_received_at || null,
      reading: `${a.sample_rate_hz} Hz · ${a.streams?.length || 0} stream(s) · loss ${((a.streams?.[0]?.packet_loss_fraction ?? 0) * 100).toFixed(2)}%`,
      healthMessage: `Physical microphone synchronization: ${a.physical_mic_sync}. Measured localization stays disabled until bench validation.`,
      role: 'Audible-band acoustic capture and GCC-PHAT direction estimation.',
    });
  }
  if (system.camera) {
    out.push({
      id: 'camera',
      name: 'Camera',
      category: 'Visual Inspection',
      status: system.camera.fresh ? 'Online' : 'Offline',
      lastSeen: system.camera.captured_at || null,
      reading: `${system.camera.state} (${system.camera.source})`,
      healthMessage: system.camera.reason || 'Camera frame is fresh.',
      role: 'Visual context for the directional overlay.',
    });
  }
  return { isDemo: false, devices: out };
}

/** Persist a maintenance edit. Statuses without a safe backend equivalent fail closed. */
export async function patchMaintenance(baseUrl, id, patch, version) {
  const base = { actor: OPERATOR_ACTOR, note: patch.notes || null, ...(version ? { expected_version: version } : {}) };
  const path = `/api/events/${encodeURIComponent(id)}`;
  const post = (suffix, body) => apiRequest(`${path}/${suffix}`, { baseUrl, method: 'POST', body });
  switch (patch.status) {
    case 'Needs inspection':
    case 'Under maintenance':
      await post('acknowledge', base);
      break;
    case 'Repaired':
      await post('resolve', { ...base, repair_status: 'repaired' });
      break;
    case 'Unconfirmed':
      await post('verify', { ...base, decision: 'dismissed' });
      break;
    default:
      throw new ApiError(
        `Status "${patch.status}" cannot be saved: the backend verifies a repair only with a post-repair flow trial or meter comparison (POST /api/maintenance/records/{id}/verify).`,
        null,
        path
      );
  }
  return { persisted: true };
}
