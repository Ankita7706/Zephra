import { loadEvents, patchMaintenance } from './airsentryAdapter';
import { DEMO_LEAK_EVENTS } from '../data/demoData';

export const MAINTENANCE_STATUSES = [
  'New',
  'Needs inspection',
  'Under maintenance',
  'Repaired',
  'Retest pending',
  'Verified',
  'Unconfirmed',
];

export async function fetchMaintenanceLogs({ demoMode, apiBaseUrl }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      persisted: false,
      logs: DEMO_LEAK_EVENTS,
    };
  }

  return { isDemo: false, persisted: true, logs: await loadEvents(apiBaseUrl) };
}

export async function updateMaintenanceLog({ demoMode, apiBaseUrl, id, patch, version }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      persisted: false,
      id,
      patch,
    };
  }

  return patchMaintenance(apiBaseUrl, id, patch, version);
}
