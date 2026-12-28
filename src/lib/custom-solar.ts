import { ESTIMATOR_ASSUMPTIONS, EXTRA_BATTERY_PRICE } from './solar';
import type { EstimatorPackage } from './solar';

export const CUSTOM_SOLAR = { panelWatts: 650, batteryAh: 314, chargingEfficiency: 0.9 } as const;
export const UPGRADE_PAYBACK_YEARS = 3.5;
export const COMPARISON_YEARS = 10;
export const EXTRA_PANEL_PRICE = 8000;
// Conservative planning ceiling based on the manufacturer’s max PV input power (not PV access power):
// https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/SUN3-3-6-4-5-6KSG06LP1EUBM1-BM2-3394.html
// https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun7-7-6-8ksg05lp1eusm2.html
// https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun12-14-16-18ksg01lp1euam3p.html
// Other inverter models, per-MPPT currents and string voltages must be checked separately.
export const MAX_PV_TO_INVERTER_RATIO = 1.6;
export type SolarProfile = { bill: number; rate: number; daytimePercent: number; shadingPercent: number };
export type SolarComponents = { panels: number; panelWatts: number; batteries: number };

export function withinPvPlanningLimit(inverterKw: number, system: SolarComponents) {
  return inverterKw > 0 && system.panelWatts > 0 && system.panels * system.panelWatts <= inverterKw * 1000 * MAX_PV_TO_INVERTER_RATIO + 1e-8;
}

/** Planning ceiling only; actual equipment ratings and string design must also be checked. */
export function maxAdditionalPanels(inverterKw: number, system: SolarComponents) {
  if (!(inverterKw > 0) || !(system.panelWatts > 0)) return 0;
  return Math.max(0, Math.floor(inverterKw * 1000 * MAX_PV_TO_INVERTER_RATIO / system.panelWatts + 1e-10) - system.panels);
}

/** An average-day energy balance. Energy used to charge batteries is not counted twice. */
export function estimateCustomSolar(profile: SolarProfile, system: SolarComponents) {
  const { bill, rate, daytimePercent, shadingPercent } = profile;
  const dailyUse = bill / rate / 30;
  const gridBaseline = Math.min(dailyUse, ESTIMATOR_ASSUMPTIONS.continuousGridImportWatts / 1000 * 24);
  const offsettable = Math.max(0, dailyUse - gridBaseline);
  const dayDemand = offsettable * daytimePercent / 100;
  const nightDemand = offsettable - dayDemand;
  const dailyGeneration = system.panels * system.panelWatts / 1000 * ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio * (1 - shadingPercent / 100);
  const directSolar = Math.min(dayDemand, dailyGeneration);
  const solarRemaining = Math.max(0, dailyGeneration - directSolar);
  const batteryCapacity = system.batteries * CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction;
  // Charge only what can be used that evening; no grid charging or carryover is assumed.
  const batteryChargeInput = Math.min(solarRemaining, batteryCapacity / CUSTOM_SOLAR.chargingEfficiency, nightDemand / (CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency));
  const batteryDelivered = batteryChargeInput * CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
  const dayGrid = Math.max(0, dayDemand - directSolar);
  const nightGrid = Math.max(0, nightDemand - batteryDelivered);
  const gridDaily = gridBaseline + dayGrid + nightGrid;
  const estimatedBill = Math.min(bill, gridDaily * 30 * rate);
  return { dailyUse, gridBaseline, dayDemand, nightDemand, dailyGeneration, directSolar, solarRemaining, batteryCapacity, batteryChargeInput, batteryDelivered, dayGrid, nightGrid, gridDaily, estimatedBill, savings: Math.max(0, bill - estimatedBill), unusedSolar: Math.max(0, solarRemaining - batteryChargeInput) };
}

/** Explain the modeled sources of grid use, independent of the electricity rate. */
export function explainRemainingGrid(result: ReturnType<typeof estimateCustomSolar>) {
  const epsilon = 1e-7;
  const eveningShortfall = result.nightGrid > epsilon;
  return {
    daytimeShortfall: result.dayGrid > epsilon,
    eveningShortfall,
    insufficientChargingEnergy: eveningShortfall && result.solarRemaining * CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency < result.nightDemand - epsilon,
    insufficientBatteryCapacity: eveningShortfall && result.batteryCapacity * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency < result.nightDemand - epsilon,
  };
}

/** Size for the assumed average day, not a guarantee of full charging or off-grid operation. */
export function suggestCustomSolar(profile: SolarProfile, panelWatts: number = CUSTOM_SOLAR.panelWatts) {
  const dailyUse = profile.bill / profile.rate / 30;
  const gridBaseline = Math.min(dailyUse, ESTIMATOR_ASSUMPTIONS.continuousGridImportWatts / 1000 * 24);
  const offsettable = Math.max(0, dailyUse - gridBaseline);
  const nightDemand = offsettable * (1 - profile.daytimePercent / 100);
  const perBattery = CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
  const batteries = Math.max(1, Math.ceil(nightDemand / perBattery - 1e-10));
  return { batteries, panels: panelsForBattery(profile, batteries, panelWatts) };
}

/** Panels required for daytime use plus charging the portion of evening demand that the batteries can deliver. */
export function panelsForBattery(profile: SolarProfile, batteries: number, panelWatts: number) {
  const dailyUse = profile.bill / profile.rate / 30;
  const offsettable = Math.max(0, dailyUse - Math.min(dailyUse, ESTIMATOR_ASSUMPTIONS.continuousGridImportWatts / 1000 * 24));
  const dayDemand = offsettable * profile.daytimePercent / 100;
  const nightDemand = offsettable - dayDemand;
  const deliveryCapacity = batteries * CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
  const chargeInput = Math.min(nightDemand, deliveryCapacity) / (CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency);
  const dailyYieldPerPanel = panelWatts / 1000 * ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio * (1 - profile.shadingPercent / 100);
  return dailyYieldPerPanel > 0 ? Math.max(1, Math.ceil((dayDemand + chargeInput) / dailyYieldPerPanel - 1e-10)) : 0;
}

/** Panels to cover estimated daytime use and fully recharge the usable battery capacity on an average day. */
export function panelsForFullRecharge(profile: SolarProfile, batteries: number, panelWatts: number) {
  const dailyUse = profile.bill / profile.rate / 30;
  const offsettable = Math.max(0, dailyUse - Math.min(dailyUse, ESTIMATOR_ASSUMPTIONS.continuousGridImportWatts / 1000 * 24));
  const dayDemand = offsettable * profile.daytimePercent / 100;
  const usableCapacity = batteries * CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction;
  const yieldPerPanel = panelWatts / 1000 * ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio * (1 - profile.shadingPercent / 100);
  if (!(yieldPerPanel > 0) || !Number.isFinite(yieldPerPanel)) return null;
  return Math.ceil((dayDemand + usableCapacity / CUSTOM_SOLAR.chargingEfficiency) / yieldPerPanel - 1e-10);
}

/** Find the next larger listed inverter that can support the desired panels and batteries. */
export function nextPackageForCharging<T extends EstimatorPackage>(profile: SolarProfile, current: SolarComponents, inverterKw: number, packages: T[]) {
  const required = panelsForBattery(profile, current.batteries, current.panelWatts);
  if (!required || required <= current.panels) return null;
  const candidates = packages.filter(pkg => pkg.inverter_kw > inverterKw && pkg.panel_watts === current.panelWatts && withinPvPlanningLimit(pkg.inverter_kw, { panels: pkg.panels, panelWatts: pkg.panel_watts, batteries: pkg.batteries })).map(pkg => {
    const panels = Math.max(required, current.panels, pkg.panels);
    const batteries = Math.max(current.batteries, pkg.batteries);
    const system = { panels, panelWatts: pkg.panel_watts, batteries };
    if (!withinPvPlanningLimit(pkg.inverter_kw, system)) return null;
    const extraPanels = panels - pkg.panels;
    const extraBatteries = batteries - pkg.batteries;
    const costMin = pkg.price_centavos / 100 + extraPanels * EXTRA_PANEL_PRICE + extraBatteries * EXTRA_BATTERY_PRICE.min;
    const costMax = pkg.price_centavos / 100 + extraPanels * EXTRA_PANEL_PRICE + extraBatteries * EXTRA_BATTERY_PRICE.max;
    return { pkg, system, extraPanels, extraBatteries, costMin, costMax, estimate: estimateCustomSolar(profile, system) };
  }).filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null);
  return candidates.sort((a, b) => a.pkg.inverter_kw - b.pkg.inverter_kw || a.costMax - b.costMax)[0] ?? null;
}

/** Compare an upgrade using only its added cost and the additional savings it generates. */
export function assessUpgrade(extraCostMin: number, extraCostMax: number, monthlySavings: number) {
  if (extraCostMin <= 0 || extraCostMax < extraCostMin || monthlySavings <= 0) return { paybackMin: null, paybackMax: null, recommended: false };
  const paybackMin = extraCostMin / (monthlySavings * 12);
  const paybackMax = extraCostMax / (monthlySavings * 12);
  return { paybackMin, paybackMax, recommended: paybackMax <= UPGRADE_PAYBACK_YEARS };
}

/** Find a component-only upgrade with the strongest estimated net benefit within the payback horizon. */
export function suggestEconomicUpgrade(profile: SolarProfile, base: SolarComponents, panelPrice: number, batteryMin: number, batteryMax: number, panelLimit = 10000) {
  const current = estimateCustomSolar(profile, base);
  const perBattery = CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
  const maxExtraBatteries = Math.max(0, Math.min(1000, Math.ceil(current.nightDemand / perBattery) - base.batteries));
  const yieldPerPanel = base.panelWatts / 1000 * ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio * (1 - profile.shadingPercent / 100);
  if (yieldPerPanel <= 0) return null;
  const daytimePanels = Math.ceil(current.dayDemand / yieldPerPanel - 1e-10) - base.panels;
  let best: { extraPanels: number; extraBatteries: number; monthlySavings: number; paybackMin: number; paybackMax: number; netBenefit: number } | null = null;
  for (let extraBatteries = 0; extraBatteries <= maxExtraBatteries; extraBatteries++) {
    const fullPanels = panelsForBattery(profile, base.batteries + extraBatteries, base.panelWatts) - base.panels;
    // Between daytime and storage saturation points, incremental savings per panel are linear.
    const panelCandidates = new Set([0, 1, daytimePanels - 1, daytimePanels, daytimePanels + 1, fullPanels - 1, fullPanels, panelLimit - 1, panelLimit]);
    for (const extraPanels of panelCandidates) {
      if (extraPanels < 0 || extraPanels > panelLimit || extraPanels > 10000 || (extraPanels === 0 && extraBatteries === 0)) continue;
      const candidate = estimateCustomSolar(profile, { ...base, panels: base.panels + extraPanels, batteries: base.batteries + extraBatteries });
      const monthlySavings = Math.max(0, current.estimatedBill - candidate.estimatedBill);
      const minCost = extraPanels * panelPrice + extraBatteries * batteryMin;
      const maxCost = extraPanels * panelPrice + extraBatteries * batteryMax;
      const assessment = assessUpgrade(minCost, maxCost, monthlySavings);
      if (!assessment.recommended || assessment.paybackMin === null || assessment.paybackMax === null) continue;
      const netBenefit = monthlySavings * 12 * UPGRADE_PAYBACK_YEARS - maxCost;
      if (!best || netBenefit > best.netBenefit + 1e-8 || (Math.abs(netBenefit - best.netBenefit) < 1e-8 && maxCost < best.extraPanels * panelPrice + best.extraBatteries * batteryMax)) {
        best = { extraPanels, extraBatteries, monthlySavings, paybackMin: assessment.paybackMin, paybackMax: assessment.paybackMax, netBenefit };
      }
    }
  }
  return best;
}

/** Select the lowest estimated 10-year investment plus grid-bill cost.
 * Use the upper battery price for comparison and retain simpler systems on ties. */
export function recommendNearestPackage<T extends EstimatorPackage>(profile: SolarProfile, packages: T[]) {
  type Candidate = { pkg: T; extraPanels: number; extraBatteries: number; estimatedBill: number; costMin: number; costMax: number; paybackMax: number };
  const candidates: Candidate[] = [];
  const validPackages = packages.filter(pkg => withinPvPlanningLimit(pkg.inverter_kw, { panels: pkg.panels, panelWatts: pkg.panel_watts, batteries: pkg.batteries }));
  for (const pkg of validPackages) {
    const base = { panels: pkg.panels, panelWatts: pkg.panel_watts, batteries: pkg.batteries };
    const limit = maxAdditionalPanels(pkg.inverter_kw, base);
    const baseResult = estimateCustomSolar(profile, base);
    const perBattery = CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
    const maxGeneration = estimateCustomSolar(profile, { ...base, panels: base.panels + limit }).dailyGeneration;
    const usefulBatteries = Math.ceil(Math.min(baseResult.nightDemand, maxGeneration * CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency) / perBattery - 1e-10);
    const maxExtraBatteries = Math.max(0, Math.min(1000, usefulBatteries - base.batteries));
    for (let extraBatteries = 0; extraBatteries <= maxExtraBatteries; extraBatteries++) {
      for (let extraPanels = 0; extraPanels <= limit; extraPanels++) {
        const estimatedBill = estimateCustomSolar(profile, { ...base, panels: base.panels + extraPanels, batteries: base.batteries + extraBatteries }).estimatedBill;
        const costMin = pkg.price_centavos / 100 + extraPanels * EXTRA_PANEL_PRICE + extraBatteries * EXTRA_BATTERY_PRICE.min;
        const costMax = pkg.price_centavos / 100 + extraPanels * EXTRA_PANEL_PRICE + extraBatteries * EXTRA_BATTERY_PRICE.max;
        const paybackMax = systemPayback(profile.bill, estimatedBill, costMin, costMax)?.maxYears ?? Infinity;
        candidates.push({ pkg, extraPanels, extraBatteries, estimatedBill, costMin, costMax, paybackMax });
      }
    }
  }
  const best = candidates.sort((a, b) => {
    const tenYearDifference = (a.costMax + a.estimatedBill * COMPARISON_YEARS * 12) - (b.costMax + b.estimatedBill * COMPARISON_YEARS * 12);
    return Math.abs(tenYearDifference) > 1e-7 ? tenYearDifference : a.costMax - b.costMax || a.estimatedBill - b.estimatedBill;
  })[0];
  if (!best) return null;
  const suggested = suggestCustomSolar(profile, best.pkg.panel_watts);
  const largestSize = Math.max(...validPackages.map(pkg => (pkg.panels + maxAdditionalPanels(pkg.inverter_kw, { panels: pkg.panels, panelWatts: pkg.panel_watts, batteries: pkg.batteries })) * pkg.panel_watts / 1000));
  return { ...best, aboveRange: suggested.panels * best.pkg.panel_watts / 1000 > largestSize };
}

/** Minimum average-day battery capacity and panel count to reach the target under the simple energy model. */
export function suggestUpgradeForTarget(profile: SolarProfile, base: SolarComponents, targetBill = 1000, panelLimit = 10000) {
  const current = estimateCustomSolar(profile, base);
  const targetDailyGrid = targetBill / profile.rate / 30;
  if (targetDailyGrid < current.gridBaseline - 1e-8) return { possible: false, extraPanels: 0, extraBatteries: 0, reason: 'grid-baseline' as const };
  const requiredOffset = Math.max(0, current.dailyUse - targetDailyGrid);
  const directNeeded = Math.min(current.dayDemand, requiredOffset);
  const batteryNeeded = Math.max(0, requiredOffset - directNeeded);
  const perBattery = CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
  const totalBatteries = Math.max(base.batteries, Math.ceil(batteryNeeded / perBattery - 1e-10));
  const yieldPerPanel = base.panelWatts / 1000 * ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio * (1 - profile.shadingPercent / 100);
  if (yieldPerPanel <= 0) return { possible: false, extraPanels: 0, extraBatteries: 0, reason: 'no-generation' as const };
  const solarNeeded = (batteryNeeded > 0 ? current.dayDemand : directNeeded) + batteryNeeded / (CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency);
  const totalPanels = Math.max(base.panels, Math.ceil(solarNeeded / yieldPerPanel - 1e-10));
  if (totalPanels - base.panels > panelLimit) return { possible: false, extraPanels: panelLimit, extraBatteries: totalBatteries - base.batteries, reason: 'panel-limit' as const };
  return { possible: true, extraPanels: totalPanels - base.panels, extraBatteries: totalBatteries - base.batteries };
}

/** Lowest bill achievable by adding components to the current inverter, without a payback cutoff. */
export function lowestBillUpgrade(profile: SolarProfile, current: SolarComponents, inverterKw: number) {
  if (!withinPvPlanningLimit(inverterKw, current)) return null;
  const currentResult = estimateCustomSolar(profile, current);
  const limit = maxAdditionalPanels(inverterKw, current);
  const perBattery = CUSTOM_SOLAR.batteryAh * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000 * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency;
  const maxGeneration = estimateCustomSolar(profile, { ...current, panels: current.panels + limit }).dailyGeneration;
  const usefulBatteries = Math.ceil(Math.min(currentResult.nightDemand, maxGeneration * CUSTOM_SOLAR.chargingEfficiency * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency) / perBattery - 1e-10);
  const maxExtraBatteries = Math.max(0, Math.min(1000, usefulBatteries - current.batteries));
  let best: { extraPanels: number; extraBatteries: number; estimatedBill: number; costMin: number; costMax: number; monthlySavings: number } | null = null;
  for (let batteries = 0; batteries <= maxExtraBatteries; batteries++) {
    for (let panels = 0; panels <= limit; panels++) {
      if (!panels && !batteries) continue;
      const result = estimateCustomSolar(profile, { ...current, panels: current.panels + panels, batteries: current.batteries + batteries });
      const costMin = panels * EXTRA_PANEL_PRICE + batteries * EXTRA_BATTERY_PRICE.min;
      const costMax = panels * EXTRA_PANEL_PRICE + batteries * EXTRA_BATTERY_PRICE.max;
      if (result.estimatedBill >= currentResult.estimatedBill - 1e-7) continue;
      if (!best || result.estimatedBill < best.estimatedBill - 1e-7 || (Math.abs(result.estimatedBill - best.estimatedBill) <= 1e-7 && costMax < best.costMax)) {
        best = { extraPanels: panels, extraBatteries: batteries, estimatedBill: result.estimatedBill, costMin, costMax, monthlySavings: currentResult.estimatedBill - result.estimatedBill };
      }
    }
  }
  return best ? { ...best, reachesGridFloor: best.estimatedBill <= currentResult.gridBaseline * 30 * profile.rate + 1e-7 } : null;
}

/** Simple payback for the whole system, using annual savings against today's bill. */
export function systemPayback(billBefore: number, billAfter: number, investmentMin: number, investmentMax: number) {
  if (![billBefore, billAfter, investmentMin, investmentMax].every(Number.isFinite) || billBefore <= billAfter || billAfter < 0 || investmentMin <= 0 || investmentMax < investmentMin) return null;
  const annualSavings = (billBefore - billAfter) * 12;
  return { minYears: investmentMin / annualSavings, maxYears: investmentMax / annualSavings };
}
