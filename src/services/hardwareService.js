// @ts-check
/**
 * Typed (JSDoc) client for the Phase 9 backend endpoints. Every function talks to the real backend and throws
 * ApiError on failure. Nothing here substitutes demo or synthetic values when hardware is unavailable.
 */
import { apiRequest, DEFAULT_API_BASE_URL } from './api';

/** @typedef {{id:string,name:string,kind:string,interface:string,pins:string,i2c_address?:string|null,state:string,reason?:string|null,
 *   quality?:Record<string,string>,last_reading_at?:string|null,last_reading?:Record<string,number>|null,update_hz?:number|null,
 *   errors?:number,calibration?:{status:string,version:string|null,note:string|null}}} HardwareComponent */
/** @typedef {{device_id:string|null,device_state:string,device_age_s?:number|null,firmware_version?:string|null,
 *   supported_commands?:string[],components:HardwareComponent[],excluded_hardware:string[]}} HardwareStatus */
/** @typedef {{device_id:string,state:string,current_c?:number|null,delta_c?:number|null,z?:number|null,anomaly_score?:number|null,
 *   rate_c_per_min?:number|null,window?:{min_c:number,max_c:number,rolling_mean_c:number,samples:number,seconds:number},
 *   baseline?:{median_c:number,sigma_c:number,samples:number,captured_at:string}|null,thresholds?:Record<string,number|boolean>,
 *   quality?:Record<string,any>,spatial?:boolean,fusion_note?:string|null,rate_warning?:boolean,sigma_floored?:boolean}} ThermalStatus */
/** @typedef {{band:string,power_fs2:number|null,relative:number|null,anomaly_z:number|null}} BandRow */
/** @typedef {{available:boolean,reason?:string,device_id?:string,window_status?:string,usable_for_baseline_and_models?:boolean,
 *   bands?:BandRow[],channels?:{mic:string,rms_dbfs:number,clipping_percent:number,clipped_samples:number,dominant_frequency_hz:number|null,health:string}[],
 *   rms_dbfs_mean?:number,max_clipping_percent?:number,dominant_frequency_hz?:number|null,baseline_state?:string,limitations?:string}} BandsResult */

export const backendConfigured = () => Boolean(DEFAULT_API_BASE_URL);
const get = (path, opts) => apiRequest(path, opts);
const post = (path, body = {}, opts = {}) => apiRequest(path, { method: 'POST', body, ...opts });

/** @returns {Promise<ThermalStatus>} */ export const fetchThermal = (opts) => get('/api/thermal/status', opts);
export const fetchThermalHistory = (limit = 600, opts) => get(`/api/thermal/history?limit=${limit}`, opts);
export const captureThermalBaseline = (note) => post('/api/thermal/baseline', { note: note || null });
export const resetThermalBaseline = () => post('/api/thermal/baseline/reset', {});

/** @returns {Promise<BandsResult>} */ export const fetchBands = (opts) => get('/api/acoustics/bands', opts);
export const fetchSpectrum = (opts) => get('/api/acoustics/spectrum', opts);
export const fetchWaveform = (channel = 0, opts) => get(`/api/acoustics/waveform?channel=${channel}`, opts);
export const captureBandBaseline = (note) => post('/api/acoustics/baseline', { note: note || null });
export const resetBandBaseline = () => post('/api/acoustics/baseline/reset', {});

/** @returns {Promise<HardwareStatus>} */ export const fetchHardware = (opts) => get('/api/hardware/status', opts);
export const fetchHardwareHistory = (limit = 120, opts) => get(`/api/hardware/history?limit=${limit}`, opts);
export const fetchHardwareLogs = (limit = 100, opts) => get(`/api/hardware/logs?limit=${limit}`, opts);
export const fetchCommands = (deviceId, opts) => get(`/api/hardware/commands${deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : ''}`, opts);
export const sendCommand = (deviceId, action, muteS) =>
  post('/api/hardware/commands', { device_id: deviceId, action, ...(muteS ? { mute_s: muteS } : {}) });

export const fetchLatestTelemetry = (opts) => get('/api/telemetry/latest', opts);
export const fetchTelemetryHistory = (limit = 300, opts) => get(`/api/telemetry/history?limit=${limit}`, opts);
export const fetchCalibration = (deviceId, opts) => get(`/api/devices/${encodeURIComponent(deviceId)}/calibration`, opts);

export const fetchInferenceStatus = (opts) => get('/api/inference/status', opts);
export const fetchMlStatus = (opts) => get('/api/ml/status', opts);
export const fetchInferenceLatest = (opts) => get('/api/inference/latest', opts);
export const fetchFusionLatest = (opts) => get('/api/fusion/latest', opts);

export const fetchDatasetStatistics = (opts) => get('/api/dataset/statistics', opts);
export const fetchDatasetSessions = (opts) => get('/api/dataset/sessions', opts);
export const fetchDatasetRecordings = (opts) => get('/api/dataset/recordings', opts);
export const createDatasetSession = (body) => post('/api/dataset/sessions', body);
export const completeDatasetSession = (id) => post(`/api/dataset/sessions/${id}/complete`, {});
export const startRecording = (body) => post('/api/dataset/recordings/start', body);
export const stopRecording = (id) => post(`/api/dataset/recordings/${id}/stop`, {});

export const fetchAudioStatus = (opts) => get('/api/audio/status', opts);
export const fetchSystemStatus = (opts) => get('/api/system/status', opts);

/** WebSocket URL derived from the configured API base URL. */
export function liveSocketUrl() {
  if (!DEFAULT_API_BASE_URL) return null;
  return `${DEFAULT_API_BASE_URL.replace(/^http/, 'ws')}/ws/live`;
}
