/**
 * Central API client for Zephra.
 * Uses VITE_API_BASE_URL when configured. Does NOT silently swallow real API errors
 * or replace failed real requests with fake data.
 */

export const DEFAULT_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = null, endpoint = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

/** @param {string} endpoint @param {{baseUrl?:string, method?:string, body?:any, signal?:AbortSignal}} [options] */
export async function apiRequest(endpoint, { baseUrl = DEFAULT_API_BASE_URL, method = 'GET', body = null, signal } = {}) {
  if (!baseUrl) {
    throw new ApiError('No backend API base URL configured.', null, endpoint);
  }

  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const headers = {
    Accept: 'application/json',
  };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(`Network error reaching ${url}: ${err.message}`, null, endpoint);
  }

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const payload = await response.json();
      detail = payload?.message || payload?.detail || detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(`API ${response.status}: ${detail}`, response.status, endpoint);
  }

  if (response.status === 204) return null;
  return response.json();
}
