import { apiRequest } from './api';
import { DEMO_LEAK_EVENTS, DEMO_MIC_CHANNELS } from '../data/demoData';

/**
 * Expected backend contracts:
 * - GET /api/leaks -> { events: [...] }
 * - GET /api/leaks/localization -> { channels: [...], candidateAzimuthDeg, coherence, statusMessage }
 */

export async function fetchLeakDetectionData({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      events: DEMO_LEAK_EVENTS,
      channels: DEMO_MIC_CHANNELS,
      cameraImageUrl: null,
    };
  }

  const [leaksRes, channelsRes] = await Promise.all([
    apiRequest('/api/leaks', { baseUrl: apiBaseUrl }),
    apiRequest('/api/monitoring/channels', { baseUrl: apiBaseUrl }),
  ]);

  return {
    isDemo: false,
    events: leaksRes?.events || [],
    channels: channelsRes?.channels || [],
    cameraImageUrl: leaksRes?.cameraImageUrl || null,
  };
}
