import { apiRequest } from './api';
import { DEMO_LEAK_EVENTS } from '../data/demoData';

/**
 * Expected backend contracts:
 * - GET /api/maintenance/logs -> { logs: [...] }
 * - PATCH /api/maintenance/logs/:id -> { log: {...} }
 * - POST /api/maintenance/logs/:id/retest -> { log: {...} }
 */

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

  const data = await apiRequest('/api/maintenance/logs', { baseUrl: apiBaseUrl });
  return {
    isDemo: false,
    persisted: true,
    logs: data?.logs || [],
  };
}

export async function updateMaintenanceLog({ demoMode, apiBaseUrl, id, patch }) {
  if (demoMode || !apiBaseUrl) {
    return {
      isDemo: true,
      persisted: false,
      id,
      patch,
    };
  }

  return apiRequest(`/api/maintenance/logs/${encodeURIComponent(id)}`, {
    baseUrl: apiBaseUrl,
    method: 'PATCH',
    body: patch,
  });
}
