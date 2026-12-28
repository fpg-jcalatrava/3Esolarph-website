import { ESTIMATOR_ASSUMPTIONS } from './solar';

export type ApplianceLoad = { quantity: number; watts: number };
export type AppliancePackage = { slug: string; name: string; inverter_kw: number; panels: number; panel_watts: number; price_centavos: number; batteries: number; battery_ah: number; battery_kwh?: number | null };

export const APPLIANCE_EXAMPLES = [
  { name: 'LED light', watts: 10 }, { name: 'Electric fan', watts: 60 },
  { name: 'Refrigerator', watts: 150 }, { name: 'Television', watts: 100 },
  { name: 'Laptop', watts: 65 }, { name: 'Wi-Fi router', watts: 15 },
  { name: 'Air conditioner', watts: 1200 }, { name: 'Rice cooker', watts: 700 },
] as const;

/** Example only: all listed devices run together at their chosen wattage for the same hours. */
export function recommendForAppliances<T extends AppliancePackage>(loads: ApplianceLoad[], hours: number, packages: T[], assumptions: {peakSunHours:number;performanceRatio:number} = ESTIMATOR_ASSUMPTIONS) {
  const totalWatts = loads.reduce((sum, item) => sum + item.quantity * item.watts, 0);
  if (totalWatts <= 0 || hours <= 0 || hours > 24 || packages.length === 0) return null;
  const dailyKwh = totalWatts * hours / 1000;
  // Use the shared sun and performance assumptions plus 10% illustrative shading.
  const requiredPvKwp = dailyKwh / (assumptions.peakSunHours * assumptions.performanceRatio * 0.9);
  const selected = [...packages].filter(p => p.inverter_kw * 1000 >= totalWatts && p.panels * p.panel_watts / 1000 >= requiredPvKwp).sort((a,b) => a.price_centavos - b.price_centavos || a.inverter_kw - b.inverter_kw)[0] ?? null;
  return { totalWatts, dailyKwh, requiredPvKwp, selected };
}

/** A sample of simultaneous running loads, not a prediction of a customer's appliances. */
export function exampleAppliances(inverterKw: number) {
  const choices = [{name:'LED lights', quantity:4, watts:10}, {name:'Electric fans', quantity:2, watts:60}, {name:'Refrigerator', quantity:1, watts:150}, {name:'Television', quantity:1, watts:100}, {name:'Wi-Fi router', quantity:1, watts:15}, {name:'Air conditioner', quantity:1, watts:1200}];
  let totalWatts = 0;
  const items = choices.filter(item => { const next = totalWatts + item.quantity * item.watts; if (next > inverterKw * 1000 * 0.5) return false; totalWatts = next; return true; });
  return { items, totalWatts };
}

/** Constant-load illustration, not a system design or backup guarantee. */
export function estimateAppliances(loads: ApplianceLoad[], inverterKw: number, batteryCount: number, batteryAh: number, batteryKwh?: number | null) {
  const totalWatts = loads.reduce((sum, item) => sum + item.quantity * item.watts, 0);
  const exceedsInverter = totalWatts > inverterKw * 1000;
  const perBattery = batteryKwh && Number.isFinite(batteryKwh) && batteryKwh > 0 ? batteryKwh : batteryAh === 314 ? batteryAh * 51.2 / 1000 : null;
  const batteryNominalKwh = perBattery !== null && batteryCount > 0 ? batteryCount * perBattery : null;
  const availableKwh = batteryNominalKwh === null ? null : batteryNominalKwh * 0.9 * 0.9;
  const runtimeHours = totalWatts > 0 && !exceedsInverter && availableKwh !== null ? availableKwh * 1000 / totalWatts : null;
  return { totalWatts, exceedsInverter, batteryNominalKwh, availableKwh, runtimeHours };
}

/** Compact, bounded URL state for sharing the planner between package pages. */
export function parseApplianceQuery(loads: string | undefined, hours: string | undefined) {
  const entries = (loads ?? '').split(',');
  const parsed = entries.length === APPLIANCE_EXAMPLES.length ? entries.map(entry => {
    const match = /^(\d{1,2}):(\d{1,5})$/.exec(entry);
    if (!match) return null;
    const quantity = Number(match[1]), watts = Number(match[2]);
    return quantity <= 10 && watts >= 1 && watts <= 20000 ? { quantity, watts } : null;
  }) : [];
  const validHours = hours !== undefined && hours.trim() !== '' && Number.isFinite(Number(hours)) && Number(hours) > 0 && Number(hours) <= 24;
  return { loads: parsed.length === APPLIANCE_EXAMPLES.length && parsed.every((item): item is ApplianceLoad => item !== null) ? parsed as ApplianceLoad[] : null, hours: validHours ? hours : '6' };
}
