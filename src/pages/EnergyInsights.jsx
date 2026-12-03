import React, { useMemo, useState } from 'react';
import { Calculator, IndianRupee, RotateCcw, Zap, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ILLUSTRATIVE_ENERGY_EXAMPLE } from '../data/demoData';
import { buildDutyScenarioSeries, calculateEnergyOpportunity } from '../services/energyService';
import StatCard from '../components/ui/StatCard';
import DataCard from '../components/ui/DataCard';
import StatusBadge from '../components/ui/StatusBadge';
import EnergySavingsChart from '../components/charts/EnergySavingsChart';
import { formatCurrencyINR } from '../utils/formatters';

export default function EnergyInsights() {
  const { tariffInrPerKwh, addToast } = useApp();

  const [inputs, setInputs] = useState({
    loadedPowerKw: ILLUSTRATIVE_ENERGY_EXAMPLE.loadedPowerKw,
    unloadedPowerKw: ILLUSTRATIVE_ENERGY_EXAMPLE.unloadedPowerKw,
    dutyBeforePct: ILLUSTRATIVE_ENERGY_EXAMPLE.dutyBeforePct,
    dutyAfterPct: ILLUSTRATIVE_ENERGY_EXAMPLE.dutyAfterPct,
    hoursPerDay: ILLUSTRATIVE_ENERGY_EXAMPLE.hoursPerDay,
    daysPerYear: ILLUSTRATIVE_ENERGY_EXAMPLE.daysPerYear,
    tariffInrPerKwh: tariffInrPerKwh || ILLUSTRATIVE_ENERGY_EXAMPLE.tariffInrPerKwh,
  });

  const [assumeZeroUnloaded, setAssumeZeroUnloaded] = useState(true);

  const effectiveInputs = useMemo(
    () => ({
      ...inputs,
      unloadedPowerKw: assumeZeroUnloaded ? 0 : inputs.unloadedPowerKw,
    }),
    [inputs, assumeZeroUnloaded]
  );

  const result = useMemo(() => calculateEnergyOpportunity(effectiveInputs), [effectiveInputs]);
  const scenarioSeries = useMemo(() => buildDutyScenarioSeries(effectiveInputs), [effectiveInputs]);

  const dutyValidationError =
    Number(inputs.dutyAfterPct) > Number(inputs.dutyBeforePct)
      ? 'Estimated duty cycle after repair should not exceed duty cycle before repair.'
      : null;

  const updateField = (field, rawValue) => {
    const val = rawValue === '' ? '' : Number(rawValue);
    setInputs((prev) => ({ ...prev, [field]: val }));
  };

  const resetToIllustrative = () => {
    setAssumeZeroUnloaded(true);
    setInputs({ ...ILLUSTRATIVE_ENERGY_EXAMPLE });
    addToast({
      title: 'Reset to Illustrative Example',
      description: 'Loaded 7.5 kW, 60% → 20% duty cycle, ₹8/kWh reference parameters.',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-5">
      {/* Scope & Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-2xl border-2 border-[#335441] bg-[#00311e] p-4 text-xs text-[#335441] nb-shadow">
        <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#335441]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-display text-sm font-extrabold">
            Illustrative Energy Advisory — Estimated Avoidable Future Electrical Consumption
          </p>
          <p className="font-medium leading-relaxed">
            The bicycle-tyre prototype does not directly measure compressor electrical energy. This advisory converts
            user-entered or metered compressor power and duty-cycle assumptions into estimated avoidable electrical
            consumption (not recovered air or recovered heat).
          </p>
        </div>
      </div>

      {/* Output KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Est. Daily Energy Opportunity"
          value={`${result.dailyEnergyKwh.toLocaleString('en-IN')} kWh/day`}
          subtitle={`Avoided duty: ${result.avoidedDutyPct}%`}
          badge="Illustrative Estimate"
          badgeVariant="info"
          icon={Zap}
          accent="cyan"
        />
        <StatCard
          title="Est. Annual Energy Opportunity"
          value={`${Math.round(result.annualEnergyKwh).toLocaleString('en-IN')} kWh/yr`}
          subtitle={`${inputs.hoursPerDay || 0} h/day × ${inputs.daysPerYear || 0} days/yr`}
          badge="Illustrative Estimate"
          badgeVariant="info"
          icon={Calculator}
          accent="cyan"
        />
        <StatCard
          title="Est. Annual Cost Opportunity"
          value={formatCurrencyINR(result.annualCostInr)}
          subtitle={`Tariff: ₹${inputs.tariffInrPerKwh || 0}/kWh (assumed)`}
          badge="Not Measured Savings"
          badgeVariant="warning"
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          title="Duty-Cycle Comparison"
          value={`${inputs.dutyBeforePct || 0}% → ${inputs.dutyAfterPct || 0}%`}
          subtitle={`Net power delta: ${result.netPowerKw} kW`}
          badge={assumeZeroUnloaded ? 'Unloaded = 0 kW' : 'Load/Unload'}
          badgeVariant="neutral"
          icon={Zap}
          accent="slate"
        />
      </div>

      {/* Inputs + Scenario Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <DataCard
          className="lg:col-span-2"
          title="Compressor & Tariff Inputs"
          subtitle="User-entered assumptions (no live power meter connected)"
          action={
            <button
              type="button"
              onClick={resetToIllustrative}
              className="nb-btn inline-flex items-center gap-1 bg-[#00311e] px-2.5 py-1 text-[11px] font-bold text-[#335441]"
            >
              <RotateCcw className="h-3 w-3" />
              Illustrative Example
            </button>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-bold text-[#335441]">Loaded Power (kW)</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={inputs.loadedPowerKw}
                  onChange={(e) => updateField('loadedPowerKw', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="font-bold text-[#335441]">Unloaded Power (kW)</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  disabled={assumeZeroUnloaded}
                  value={assumeZeroUnloaded ? 0 : inputs.unloadedPowerKw}
                  onChange={(e) => updateField('unloadedPowerKw', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] disabled:bg-[#F7E5C1] disabled:text-[#335441]/40 focus:outline-none"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 rounded-xl border-2 border-[#335441] bg-[#F7E5C1] px-3 py-2 text-[11px] font-bold text-[#335441]">
              <input
                type="checkbox"
                checked={assumeZeroUnloaded}
                onChange={(e) => setAssumeZeroUnloaded(e.target.checked)}
                className="h-4 w-4 accent-[#335441]"
              />
              <span>Simplified on/off assumption: assume unloaded power = 0 kW (explicitly shown)</span>
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-bold text-[#335441]">Duty Cycle Before (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={inputs.dutyBeforePct}
                  onChange={(e) => updateField('dutyBeforePct', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="font-bold text-[#335441]">Duty Cycle After (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={inputs.dutyAfterPct}
                  onChange={(e) => updateField('dutyAfterPct', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>
            </div>

            {dutyValidationError && (
              <p className="rounded-xl border-2 border-[#335441] bg-[#00311e] px-3 py-2 text-[11px] font-bold text-[#335441]">
                {dutyValidationError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="font-bold text-[#335441]">Hours / Day</span>
                <input
                  type="number"
                  min="0"
                  max="24"
                  value={inputs.hoursPerDay}
                  onChange={(e) => updateField('hoursPerDay', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="font-bold text-[#335441]">Days / Year</span>
                <input
                  type="number"
                  min="0"
                  max="366"
                  value={inputs.daysPerYear}
                  onChange={(e) => updateField('daysPerYear', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="font-bold text-[#335441]">Tariff (₹/kWh)</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={inputs.tariffInrPerKwh}
                  onChange={(e) => updateField('tariffInrPerKwh', e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-3 py-1.5 font-mono font-bold text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                />
              </label>
            </div>
          </div>
        </DataCard>

        <DataCard
          className="lg:col-span-3"
          title="Estimated Savings Across Avoided Duty Scenarios"
          subtitle="Annual kWh and ₹ opportunity vs. percentage-point reduction in loaded duty cycle"
          action={<StatusBadge variant="info">Illustrative Estimate</StatusBadge>}
        >
          <EnergySavingsChart data={scenarioSeries} height={290} />
        </DataCard>
      </div>

      {/* Model Formula & Illustrative Example Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DataCard title="Calculation Model & Assumptions" subtitle="Fixed-speed load/unload compressor equation">
          <div className="space-y-3 text-xs text-[#335441]/80">
            <div className="rounded-xl border-2 border-[#335441] bg-[#335441] p-3.5 font-mono text-[11px] font-bold text-[#00311e]">
              Estimated avoided energy = (Loaded Power − Unloaded Power) × (Duty Before − Duty After) × Operating Hours
            </div>
            <ul className="list-disc space-y-1.5 pl-4 font-medium leading-relaxed">
              <li>
                <strong>Measured vs. Assumed:</strong> In the current prototype, all compressor power, duty-cycle, and
                tariff values above are <strong>user-entered assumptions</strong>, not metered electrical measurements.
              </li>
              <li>
                <strong>Unloaded Power:</strong> For a simplified on/off compressor example, unloaded power may be
                assumed 0 kW only when explicitly stated. Real load/unload compressors draw 20–35% power while unloaded.
              </li>
              <li>
                <strong>Terminology:</strong> Results represent estimated avoidable future electrical consumption, not
                recovered air or recovered heat.
              </li>
            </ul>
          </div>
        </DataCard>

        <DataCard
          title="Illustrative Example — Not Measured Results"
          subtitle="Reference calculation from Zephra system specification"
          action={<StatusBadge variant="warning">Not Measured Results</StatusBadge>}
        >
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] px-3 py-2">
              <span className="font-bold text-[#335441]/65">Loaded electrical input</span>
              <p className="font-mono font-extrabold text-[#335441]">7.5 kW (Unloaded: 0 kW assumed)</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] px-3 py-2">
              <span className="font-bold text-[#335441]/65">Operating schedule</span>
              <p className="font-mono font-extrabold text-[#335441]">8 h/day × 300 days/yr</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] px-3 py-2">
              <span className="font-bold text-[#335441]/65">Duty cycle reduction</span>
              <p className="font-mono font-extrabold text-[#335441]">60% → 20% (40% avoided)</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#F7E5C1] px-3 py-2">
              <span className="font-bold text-[#335441]/65">Assumed tariff</span>
              <p className="font-mono font-extrabold text-[#335441]">₹8 / kWh</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] px-3 py-2">
              <span className="font-bold text-[#335441]">Illustrative energy opportunity</span>
              <p className="font-mono font-extrabold text-[#335441]">24 kWh/day • 7,200 kWh/yr</p>
            </div>
            <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] px-3 py-2">
              <span className="font-bold text-[#335441]">Illustrative annual cost opportunity</span>
              <p className="font-mono font-extrabold text-[#335441]">₹57,600 / yr</p>
            </div>
          </div>
        </DataCard>
      </div>
    </div>
  );
}
