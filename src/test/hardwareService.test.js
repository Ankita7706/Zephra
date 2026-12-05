import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as service from '../services/hardwareService';
import { ApiError } from '../services/api';

const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
beforeEach(() => vi.stubGlobal('fetch', vi.fn()));
afterEach(() => vi.unstubAllGlobals());

describe('hardwareService', () => {
  it('calls the real endpoints with the right methods and bodies', async () => {
    fetch.mockImplementation(() => ok({}));
    await service.fetchThermal();
    await service.captureBandBaseline('note');
    await service.sendCommand('esp32-1', 'mute', 300);
    await service.sendCommand('esp32-1', 'test_beep');
    const calls = fetch.mock.calls.map(([url, init]) => [url, init?.method, init?.body]);
    expect(calls[0][0]).toBe('http://api.test/api/thermal/status');
    expect(calls[1]).toEqual(['http://api.test/api/acoustics/baseline', 'POST', JSON.stringify({ note: 'note' })]);
    expect(JSON.parse(calls[2][2])).toEqual({ device_id: 'esp32-1', action: 'mute', mute_s: 300 });
    expect(JSON.parse(calls[3][2])).toEqual({ device_id: 'esp32-1', action: 'test_beep' });
  });

  it('throws on failure and never substitutes data', async () => {
    fetch.mockImplementation(() => Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({ error: { message: 'down' } }), text: () => Promise.resolve('') }));
    await expect(service.fetchHardware()).rejects.toBeInstanceOf(ApiError);
    fetch.mockImplementation(() => Promise.reject(new TypeError('network')));
    await expect(service.fetchBands()).rejects.toBeInstanceOf(ApiError);
  });

  it('derives the websocket URL from the API base URL', () => {
    expect(service.liveSocketUrl()).toBe('ws://api.test/ws/live');
    expect(service.backendConfigured()).toBe(true);
  });
});
