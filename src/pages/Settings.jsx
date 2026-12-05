import BackendModeCard from '../components/hardware/BackendModeCard';
import React, { useState } from 'react';
import { Save, ShieldCheck, Server, Lock, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_API_BASE_URL } from '../services/api';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';

const UNIT_OPTIONS = [
  { value: 'kPa', label: 'kPa (Kilopascals)' },
  { value: 'bar', label: 'bar' },
  { value: 'psi', label: 'psi' },
];

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-7 w-14 shrink-0 items-center rounded-full border-2 border-[#335441] p-0.5 transition-colors ${
        checked ? 'bg-[#AAB883] justify-end' : 'bg-[#fef7e5] justify-start'
      }`}
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#335441] bg-[#00311e] text-[8px] font-extrabold text-[#fef7e5]">
        {checked ? 'ON' : ''}
      </span>
    </button>
  );
}

export default function Settings() {
  const {
    demoMode,
    setDemoMode,
    apiBaseUrl,
    setApiBaseUrl,
    selectedPlant,
    pressureUnit,
    setPressureUnit,
    tariffInrPerKwh,
    setTariffInrPerKwh,
    addToast,
  } = useApp();

  const [urlDraft, setUrlDraft] = useState(apiBaseUrl);
  const [tariffDraft, setTariffDraft] = useState(tariffInrPerKwh);
  const [notifyLeak, setNotifyLeak] = useState(true);
  const [notifyOffline, setNotifyOffline] = useState(true);

  const handleSaveConnection = (e) => {
    e.preventDefault();
    const cleaned = urlDraft.trim().replace(/\/$/, '');
    setApiBaseUrl(cleaned);
    setTariffInrPerKwh(Number(tariffDraft) || 8);
    if (!cleaned && !demoMode) {
      setDemoMode(true);
    }
    addToast({
      title: 'Settings updated',
      description: cleaned
        ? `API base URL set to ${cleaned}.`
        : 'Running with no backend URL (Demo Mode active).',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Plant & Units */}
        <BackendModeCard />

        <DataCard title="Plant, Units & Energy Tariff" subtitle="Display preferences for this operator session">
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#AAB883] p-3.5 text-[#00311e]">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#00311e]/80">
                Active Site
              </span>
              <p className="font-display mt-0.5 text-sm font-extrabold text-[#00311e]">{selectedPlant.name}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#00311e]/85">{selectedPlant.notes}</p>
            </div>

            <div>
              <span className="block font-bold text-[#00311e]">Pressure Display Unit</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {UNIT_OPTIONS.map((opt) => {
                  const active = pressureUnit === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setPressureUnit(opt.value);
                        addToast({ title: `Pressure unit set to ${opt.value}`, variant: 'info' });
                      }}
                      className={`nb-btn py-2 px-2 text-center text-[11px] font-bold ${
                        active ? 'bg-[#00311e] text-[#fef7e5]' : 'bg-white text-[#00311e]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#00311e]">
                Default Electricity Tariff (₹/kWh)
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={tariffDraft}
                  onChange={(e) => setTariffDraft(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-2 font-mono text-xs font-bold text-[#00311e] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>
            </div>
          </div>
        </DataCard>

        {/* Data Source & Demo Mode */}
        <DataCard
          title="Data Source & Backend Connection"
          subtitle="Configured via VITE_API_BASE_URL; no secrets or keys are stored in the browser"
          action={<StatusBadge variant={demoMode ? 'info' : 'success'}>{demoMode ? 'Demo Mode' : 'API Mode'}</StatusBadge>}
        >
          <form onSubmit={handleSaveConnection} className="space-y-4 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#335441] bg-[#00311e] px-4 py-3 text-[#fef7e5]">
              <div>
                <span className="block font-display text-sm font-extrabold text-[#fef7e5]">Demo Mode</span>
                <span className="text-[11px] font-medium text-[#AAB883]">
                  Use clearly labelled synthetic demo data when no backend is connected
                </span>
              </div>
              <ToggleSwitch
                checked={demoMode}
                label="Toggle Demo Mode"
                onChange={(next) => {
                  setDemoMode(next);
                  addToast({
                    title: next ? 'Demo Mode enabled' : 'Demo Mode disabled',
                    description: next
                      ? 'Showing clearly labelled Demo Data.'
                      : 'Frontend will query configured VITE_API_BASE_URL.',
                    variant: 'info',
                  });
                }}
              />
            </div>

            <div>
              <label className="block font-bold text-[#00311e]">
                Backend API Base URL
                <div className="relative mt-1.5">
                  <Server className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#00311e]" />
                  <input
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder={DEFAULT_API_BASE_URL || 'http://localhost:8000 (leave empty for Demo Mode)'}
                    className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-3 py-2 font-mono text-xs font-bold text-[#00311e] focus:bg-[#fef7e5] focus:outline-none"
                  />
                </div>
              </label>
              <p className="mt-1.5 text-[11px] font-medium text-[#335441]/75">
                Failed real API calls will surface explicit error states rather than falling back silently to fake data.
              </p>
            </div>

            <button
              type="submit"
              className="nb-btn inline-flex items-center gap-1.5 bg-[#00311e] px-4 py-2 text-xs font-bold text-[#fef7e5]"
            >
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </button>
          </form>
        </DataCard>
      </div>

      {/* Notifications & Alert Thresholds */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DataCard
          title="Notification Preferences"
          subtitle="Operator alert channels (UI session)"
          action={<Bell className="h-4 w-4 text-[#00311e]" />}
        >
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#335441] bg-white px-3.5 py-2.5 hover:bg-[#fef7e5]/60 transition-colors">
              <span className="font-bold text-[#00311e]">Notify on suspected leak or consistent decay</span>
              <ToggleSwitch
                checked={notifyLeak}
                label="Notify on suspected leak"
                onChange={setNotifyLeak}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#335441] bg-white px-3.5 py-2.5 hover:bg-[#fef7e5]/60 transition-colors">
              <span className="font-bold text-[#00311e]">Notify on device or stream disconnection</span>
              <ToggleSwitch
                checked={notifyOffline}
                label="Notify on disconnection"
                onChange={setNotifyOffline}
              />
            </div>
          </div>
        </DataCard>

        <DataCard
          title="Alert Thresholds (Read-Only)"
          subtitle="Threshold editing requires backend configuration support"
          action={<StatusBadge variant="neutral">Read-Only</StatusBadge>}
        >
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#fef7e5] p-3.5">
              <span className="flex items-center gap-1 font-bold text-[#335441]">
                <Lock className="h-3 w-3" />
                Acoustic Anomaly Threshold
              </span>
              <p className="font-display mt-1 text-xl font-extrabold text-[#00311e]">0.60</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#fef7e5] p-3.5">
              <span className="flex items-center gap-1 font-bold text-[#335441]">
                <Lock className="h-3 w-3" />
                Hold Decay Warning Slope
              </span>
              <p className="font-display mt-1 text-xl font-extrabold text-[#00311e]">-0.50 kPa/min</p>
            </div>
          </div>
        </DataCard>
      </div>

      {/* About Zephra */}
      <DataCard title="About Zephra" subtitle="Detect the invisible. Reduce the waste.">
        <div className="flex items-start gap-3 text-xs font-medium leading-relaxed text-[#335441]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#335441] bg-[#AAB883] text-[#00311e]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p>
              <strong className="text-[#00311e]">Zephra</strong> is a research-stage compressed-air leak detection,
              audible-band localization (4× INMP441 + GCC-PHAT), and energy advisory prototype.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border-2 border-[#335441] bg-[#fef7e5] px-2.5 py-0.5 text-[11px] font-bold text-[#00311e]">
                Audible Band: 60 Hz – 15 kHz
              </span>
              <span className="rounded-full border-2 border-[#335441] bg-[#AAB883] px-2.5 py-0.5 text-[11px] font-bold text-[#00311e]">
                Human Approval Required
              </span>
              <span className="rounded-full border-2 border-[#335441] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#00311e]">
                Not Safety-Certified
              </span>
            </div>
          </div>
        </div>
      </DataCard>
    </div>
  );
}
