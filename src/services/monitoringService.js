import * as airsentry from './airsentryAdapter';
import {
  DEMO_ACOUSTIC_SERIES,
  DEMO_DEVICES,
  DEMO_MIC_CHANNELS,
  DEMO_PRESSURE_SESSIONS,
  DEMO_RECENT_ACTIVITY,
  DEMO_SYSTEM_STATUS,
  generatePressureSeries,
} from '../data/demoData';

/** Live data comes from the AirSentry backend through airsentryAdapter.js. */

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

  return airsentry.loadOverview(apiBaseUrl, range);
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

  return airsentry.loadLive(apiBaseUrl);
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

  return airsentry.loadPressureAnalysis(apiBaseUrl, range);
}

export async function fetchSystemDevices({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      devices: DEMO_DEVICES,
    };
  }

  return airsentry.loadDevices(apiBaseUrl);
}

export async function fetchModelOutput({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) return null;
  return airsentry.loadModelOutput(apiBaseUrl);
}
