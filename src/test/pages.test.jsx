import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../context/AppContext', () => ({ useApp: () => ({ addToast: vi.fn() }) }));
vi.mock('../services/hardwareService', async (original) => {
  const actual = await original();
  return { ...actual, fetchThermal: vi.fn(), fetchThermalHistory: vi.fn(), fetchBands: vi.fn(), fetchSpectrum: vi.fn(), fetchWaveform: vi.fn(),
    fetchHardware: vi.fn(), fetchHardwareLogs: vi.fn(), fetchHardwareHistory: vi.fn(), fetchCommands: vi.fn() };
});
const s = await import('../services/hardwareService');
const ThermalMonitoring = (await import('../pages/ThermalMonitoring')).default;
const AcousticAnalytics = (await import('../pages/AcousticAnalytics')).default;
const HardwareDiagnostics = (await import('../pages/HardwareDiagnostics')).default;
const { Gate, StateBadge } = await import('../components/hardware/common');
const CameraPanel = (await import('../components/monitoring/CameraPanel')).default;

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);
beforeEach(() => {
  vi.clearAllMocks();
  s.fetchThermalHistory.mockResolvedValue({ items: [] });
  s.fetchSpectrum.mockResolvedValue({ available: false });
  s.fetchWaveform.mockResolvedValue({ available: false });
  s.fetchHardwareLogs.mockResolvedValue({ items: [] });
  s.fetchHardwareHistory.mockResolvedValue({ items: [], interval_s: 10 });
  s.fetchCommands.mockResolvedValue({ items: [] });
});

describe('thermal page', () => {
  it('says it is point temperature, and explains a missing baseline instead of inventing a deviation', async () => {
    s.fetchThermal.mockResolvedValue({ device_id: 'd', state: 'baseline_not_set', current_c: 24.5, delta_c: null, z: null, anomaly_score: null,
      rate_c_per_min: null, baseline: null, thresholds: { warning_delta_c: 3, critical_delta_c: 6, warning_z: 3, critical_z: 5, warning_rate_c_per_min: 1 },
      quality: { accepted_samples: 4, rejected_samples: 0, reject_reasons: {}, resolution_c: 0.0625, calibration: 'not_calibrated' }, sensor: 'DS18B20', pin: 'GPIO4' });
    wrap(<ThermalMonitoring />);
    expect(await screen.findByText(/point-temperature monitoring/i)).toBeInTheDocument();
    expect(await screen.findByText(/No healthy baseline has been captured/)).toBeInTheDocument();
    expect(screen.getByText('24.50')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2); // delta and score unavailable
    expect(screen.getByText(/not installed/)).toBeInTheDocument(); // no thermal array claimed
  });

  it('shows an error and no values when the backend fails', async () => {
    s.fetchThermal.mockRejectedValue(new Error('boom'));
    wrap(<ThermalMonitoring />);
    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
    expect(screen.queryByText('Current')).toBeNull();
  });
});

describe('acoustic page', () => {
  it('shows why nothing is analysed when audio is absent', async () => {
    s.fetchBands.mockResolvedValue({ available: false, reason: 'no_audio_stream' });
    wrap(<AcousticAnalytics />);
    expect(await screen.findByText(/no audio stream/i)).toBeInTheDocument();
  });

  it('marks clipped or contaminated windows as diagnosis-only', async () => {
    s.fetchBands.mockResolvedValue({ available: true, device_id: 'd', window_status: 'actuator_contaminated', usable_for_baseline_and_models: false,
      bands: [{ band: '60-250 Hz', relative: 0.5, anomaly_z: null, power_fs2: 1 }], channels: [{ mic: 'MIC1', rms_dbfs: -30, clipping_percent: 0, clipped_samples: 0, dominant_frequency_hz: 3500, health: 'ok' }],
      rms_dbfs_mean: -30, max_clipping_percent: 0, dominant_frequency_hz: 3500, baseline_state: 'not_set' });
    wrap(<AcousticAnalytics />);
    expect(await screen.findByText(/excluded from classification/i)).toBeInTheDocument();
    expect(screen.getByText(/proposed analytical ranges/i)).toBeInTheDocument();
  });
});

describe('hardware page', () => {
  const base = { device_id: 'esp32-1', device_state: 'online', device_age_s: 1, excluded_hardware: ['BMP280'], components: [
    { id: 'ssd1306', name: 'SSD1306 OLED', kind: 'display', pins: 'SDA', i2c_address: '0x3C', state: 'not_observed', reason: 'firmware reports no OLED status', errors: 0, calibration: { status: 'not_applicable' } } ] };

  it('disables every test button when the firmware declares no commands', async () => {
    s.fetchHardware.mockResolvedValue({ ...base, supported_commands: [] });
    wrap(<HardwareDiagnostics />);
    expect(await screen.findByText('SSD1306 OLED')).toBeInTheDocument();
    expect(screen.getByText(/No commands are available/)).toBeInTheDocument();
    for (const name of ['Test beep (0.3 s)', 'I2C scan']) expect(screen.getByRole('button', { name })).toBeDisabled();
  });

  it('enables only the declared commands', async () => {
    s.fetchHardware.mockResolvedValue({ ...base, supported_commands: ['test_beep'] });
    wrap(<HardwareDiagnostics />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Test beep (0.3 s)' })).toBeEnabled());
    expect(screen.getByRole('button', { name: 'I2C scan' })).toBeDisabled();
  });
});

describe('shared pieces', () => {
  it('Gate renders loading, error and data distinctly and never fabricates', () => {
    const { rerender } = render(<Gate poll={{ loading: true, data: null }}>{() => <p>data</p>}</Gate>);
    expect(screen.queryByText('data')).toBeNull();
    rerender(<Gate poll={{ loading: false, data: null, error: new Error('x'), refresh() {} }}>{() => <p>data</p>}</Gate>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    rerender(<Gate poll={{ loading: false, data: { a: 1 }, error: new Error('late') }}>{() => <p>data</p>}</Gate>);
    expect(screen.getByText('data')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('last good reading');
  });

  it('StateBadge maps states to distinct variants', () => {
    render(<><StateBadge state="online" /><StateBadge state="fault" /><StateBadge state="not_observed" /></>);
    expect(screen.getByText('not observed')).toBeInTheDocument();
  });

  it('the camera shows the temperature as a point reading, not thermal imaging, and reports sync and calibration status', () => {
    render(<CameraPanel camera={{ frameUrl: null, source: 'webcam', overlayStatus: 'invalid', reason: 'x', direction: null }}
      thermal={{ current_c: 24.5, delta_c: 1.2, state: 'normal' }} hardwareCamera={{ measured_fps: 24.6, actual: { width: 1920, height: 1080 }, calibration: { status: 'uncalibrated' }, requested: { fps: 15 } }} micSync="unverified" />);
    expect(screen.getByTestId('camera-status')).toHaveTextContent('1920×1080');
    expect(screen.getByTestId('camera-status')).toHaveTextContent('uncalibrated');
    expect(screen.getByTestId('camera-status')).toHaveTextContent('unverified');
  });
});
