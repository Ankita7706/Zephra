import { apiRequest } from './api';
import {
  DEMO_ACOUSTIC_SERIES,
  DEMO_DEVICES,
  DEMO_MIC_CHANNELS,
  DEMO_PRESSURE_SESSIONS,
  DEMO_RECENT_ACTIVITY,
  DEMO_SYSTEM_STATUS,
  generatePressureSeries,
} from '../data/demoData';

/**
 * Expected backend contracts when API is connected:
 * - GET /api/monitoring/status -> { overallState, lastDataReceived, currentPressureKpa, baselinePressureKpa, ... }
 * - GET /api/monitoring/pressure?range=1h -> { points: [...], unit: 'kPa', decayRateKpaPerMin }
 * - GET /api/monitoring/acoustic -> { points: [...], channels: [...] }
 * - GET /api/devices -> { devices: [...] }
 */

export async function fetchOverviewSnapshot({ demoMode, apiBaseUrl, range = '1h' }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      supportsHardwareControl: false,
      status: DEMO_SYSTEM_STATUS,
      pressureSeries: generatePressureSeries(range),
      acousticSeries: DEMO_ACOUSTIC_SERIES,
      recentActivity: DEMO_RECENT_ACTIVITY,
    };
  }

  const [status, pressure, acoustic, activity] = await Promise.all([
    apiRequest('/api/monitoring/status', { baseUrl: apiBaseUrl }),
    apiRequest(`/api/monitoring/pressure?range=${encodeURIComponent(range)}`, { baseUrl: apiBaseUrl }),
    apiRequest('/api/monitoring/acoustic', { baseUrl: apiBaseUrl }),
    apiRequest('/api/activity/recent', { baseUrl: apiBaseUrl }),
  ]);

  return {
    isDemo: false,
    supportsHardwareControl: Boolean(status?.supportsHardwareControl),
    status,
    pressureSeries: pressure?.points || [],
    acousticSeries: acoustic?.points || [],
    recentActivity: activity?.items || [],
  };
}

export async function fetchLiveMonitoring({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      supportsSessionControl: false,
      connectionState: 'Demo Mode',
      lastDataReceived: DEMO_SYSTEM_STATUS.lastDataReceived,
      overallState: DEMO_SYSTEM_STATUS.overallState,
      currentPressureKpa: DEMO_SYSTEM_STATUS.currentPressureKpa,
      channels: DEMO_MIC_CHANNELS,
      pressureSeries: generatePressureSeries('1h'),
      cameraStreamUrl: null,
    };
  }

  const data = await apiRequest('/api/monitoring/live', { baseUrl: apiBaseUrl });
  return {
    isDemo: false,
    supportsSessionControl: Boolean(data?.supportsSessionControl),
    connectionState: data?.connectionState || 'Online',
    ...data,
  };
}

export async function fetchPressureAnalysis({ demoMode, apiBaseUrl, range = '1h', sessionId = 'sess-hold-01' }) {
  if (demoMode || !apiBaseUrl) {
    const session = DEMO_PRESSURE_SESSIONS.find((s) => s.id === sessionId) || DEMO_PRESSURE_SESSIONS[0];
    return {
      isDemo: true,
      currentPressureKpa: DEMO_SYSTEM_STATUS.currentPressureKpa,
      baselinePressureKpa: DEMO_SYSTEM_STATUS.baselinePressureKpa,
      sessions: DEMO_PRESSURE_SESSIONS,
      activeSession: session,
      pressureSeries: generatePressureSeries(range),
    };
  }

  return apiRequest(
    `/api/pressure/analysis?range=${encodeURIComponent(range)}&sessionId=${encodeURIComponent(sessionId)}`,
    { baseUrl: apiBaseUrl }
  );
}

export async function fetchSystemDevices({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      devices: DEMO_DEVICES,
    };
  }

  const data = await apiRequest('/api/devices', { baseUrl: apiBaseUrl });
  return {
    isDemo: false,
    devices: data?.devices || [],
  };
}
