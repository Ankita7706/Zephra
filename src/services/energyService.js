/**
 * Energy recovery / avoidable electrical consumption advisory calculations.
 *
 * Fixed-speed load/unload compressor model:
 *   Estimated avoided energy = (Loaded Power - Unloaded Power) * (Duty Before - Duty After) * Operating Hours
 */

export function calculateEnergyOpportunity({
  loadedPowerKw,
  unloadedPowerKw = 0,
  dutyBeforePct,
  dutyAfterPct,
  hoursPerDay,
  daysPerYear,
  tariffInrPerKwh,
}) {
  const pLoaded = Math.max(0, Number(loadedPowerKw) || 0);
  const pUnloaded = Math.max(0, Number(unloadedPowerKw) || 0);
  const netPower = Math.max(0, pLoaded - pUnloaded);

  const dBefore = Math.min(100, Math.max(0, Number(dutyBeforePct) || 0)) / 100;
  const dAfter = Math.min(100, Math.max(0, Number(dutyAfterPct) || 0)) / 100;
  const avoidedDuty = Math.max(0, dBefore - dAfter);

  const hPerDay = Math.max(0, Number(hoursPerDay) || 0);
  const dPerYear = Math.max(0, Number(daysPerYear) || 0);
  const tariff = Math.max(0, Number(tariffInrPerKwh) || 0);

  const dailyEnergyKwh = netPower * avoidedDuty * hPerDay;
  const annualEnergyKwh = dailyEnergyKwh * dPerYear;
  const annualCostInr = annualEnergyKwh * tariff;

  return {
    netPowerKw: Number(netPower.toFixed(2)),
    avoidedDutyPct: Number((avoidedDuty * 100).toFixed(1)),
    dailyEnergyKwh: Number(dailyEnergyKwh.toFixed(2)),
    annualEnergyKwh: Number(annualEnergyKwh.toFixed(1)),
    annualCostInr: Math.round(annualCostInr),
  };
}

export function buildDutyScenarioSeries({
  loadedPowerKw,
  unloadedPowerKw = 0,
  hoursPerDay,
  daysPerYear,
  tariffInrPerKwh,
}) {
  const reductions = [5, 10, 15, 20, 25, 30, 35, 40, 45];
  return reductions.map((pct) => {
    const res = calculateEnergyOpportunity({
      loadedPowerKw,
      unloadedPowerKw,
      dutyBeforePct: pct,
      dutyAfterPct: 0,
      hoursPerDay,
      daysPerYear,
      tariffInrPerKwh,
    });
    return {
      avoidedDutyLabel: `${pct}%`,
      avoidedDutyPct: pct,
      annualEnergyKwh: Math.round(res.annualEnergyKwh),
      annualCostInr: res.annualCostInr,
    };
  });
}
