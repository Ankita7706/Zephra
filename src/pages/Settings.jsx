import React, { useState } from 'react';
import { Save, ShieldCheck, Server } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_API_BASE_URL } from '../services/api';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';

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
        <DataCard title="Plant, Units & Energy Tariff" subtitle="Display preferences for this operator session">
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] p-3">
              <span className="text-[11px] font-bold text-[#335441]/75">Active Site</span>
              <p className="font-display mt-0.5 text-sm font-extrabold text-[#335441]">{selectedPlant.name}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#335441]/75">{selectedPlant.notes}</p>
            </div>

            <div>
              <label className="block font-bold text-[#335441]">
                Pressure Display Unit
                <select
                  value={pressureUnit}
                  onChange={(e) => {
                    setPressureUnit(e.target.value);
                    addToast({ title: `Pressure unit set to ${e.target.value}`, variant: 'info' });
                  }}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-2 text-xs font-bold text-[#335441] focus:outline-none"
                >
                  <option value="kPa">kPa (Kilopascals)</option>
                  <option value="bar">bar</option>
                  <option value="psi">psi</option>
                </select>
              </label>
            </div>

            <div>
              <label className="block font-bold text-[#335441]">
                Default Electricity Tariff (₹/kWh)
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={tariffDraft}
                  onChange={(e) => setTariffDraft(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-2 font-mono text-xs font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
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
            <label className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-[#00311e] px-3.5 py-2.5 text-[#fef7e5]">
              <div>
                <span className="block font-extrabold text-[#335441]">Demo Mode</span>
                <span className="text-[11px] font-medium text-[#335441]/80">
                  Use clearly labelled synthetic demo data when no backend is connected
                </span>
              </div>
              <input
                type="checkbox"
                checked={demoMode}
                onChange={(e) => {
                  const next = e.target.checked;
                  setDemoMode(next);
                  addToast({
                    title: next ? 'Demo Mode enabled' : 'Demo Mode disabled',
                    description: next
                      ? 'Showing clearly labelled Demo Data.'
                      : 'Frontend will query configured VITE_API_BASE_URL.',
                    variant: 'info',
                  });
                }}
                className="h-4 w-4 accent-[#335441]"
              />
            </label>

            <div>
              <label className="block font-bold text-[#335441]">
                Backend API Base URL
                <div className="relative mt-1">
                  <Server className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#335441]" />
                  <input
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder={DEFAULT_API_BASE_URL || 'http://localhost:8000 (leave empty for Demo Mode)'}
                    className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-3 py-2 font-mono text-xs font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                  />
                </div>
              </label>
              <p className="mt-1 text-[11px] font-medium text-[#335441]/70">
                Failed real API calls will surface explicit error states rather than falling back silently to fake data.
              </p>
            </div>

            <button
              type="submit"
              className="nb-btn inline-flex items-center gap-1.5 bg-[#335441] px-4 py-2 text-xs font-bold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </button>
          </form>
        </DataCard>
      </div>

      {/* Notifications & Alert Thresholds */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DataCard title="Notification Preferences" subtitle="Operator alert channels (UI session)">
          <div className="space-y-2.5 text-xs">
            <label className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-white px-3.5 py-2.5">
              <span className="font-bold text-[#335441]">Notify on suspected leak or consistent decay</span>
              <input
                type="checkbox"
                checked={notifyLeak}
                onChange={(e) => setNotifyLeak(e.target.checked)}
                className="h-4 w-4 accent-[#335441]"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border-2 border-[#335441] bg-white px-3.5 py-2.5">
              <span className="font-bold text-[#335441]">Notify on device or stream disconnection</span>
              <input
                type="checkbox"
                checked={notifyOffline}
                onChange={(e) => setNotifyOffline(e.target.checked)}
                className="h-4 w-4 accent-[#335441]"
              />
            </label>
          </div>
        </DataCard>

        <DataCard
          title="Alert Thresholds (Read-Only)"
          subtitle="Threshold editing requires backend configuration support"
          action={<StatusBadge variant="neutral">Read-Only</StatusBadge>}
        >
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
              <span className="font-bold text-[#335441]/65">Acoustic Anomaly Threshold</span>
              <p className="font-display mt-1 text-lg font-extrabold text-[#335441]">0.60</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-3">
              <span className="font-bold text-[#335441]/65">Hold Decay Warning Slope</span>
              <p className="font-display mt-1 text-lg font-extrabold text-[#335441]">-0.50 kPa/min</p>
            </div>
          </div>
        </DataCard>
      </div>

      {/* About Zephra */}
      <DataCard title="About Zephra" subtitle="Detect the invisible. Reduce the waste.">
        <div className="flex items-start gap-3 text-xs font-medium leading-relaxed text-[#335441]/80">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#335441]" aria-hidden="true" />
          <div className="space-y-1.5">
            <p>
              <strong>Zephra</strong> is a low-cost compressed-air leak detection, audible-band acoustic localization
              (4× INMP441 + GCC-PHAT), pressure-monitoring, and energy-recovery advisory prototype.
            </p>
            <p>
              This system is a research prototype / design-stage instrument. It is not a certified industrial safety
              device, does not claim ultrasonic (40 kHz) sensing, and never performs autonomous compressor shutdown.
            </p>
          </div>
        </div>
      </DataCard>
    </div>
  );
}
