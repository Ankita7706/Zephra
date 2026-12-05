import { loadLeakDetection } from './airsentryAdapter';
import { DEMO_LEAK_EVENTS, DEMO_MIC_CHANNELS } from '../data/demoData';

export async function fetchLeakDetectionData({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      events: DEMO_LEAK_EVENTS,
      channels: DEMO_MIC_CHANNELS,
      cameraImageUrl: null,
    };
  }

  return loadLeakDetection(apiBaseUrl);
}
