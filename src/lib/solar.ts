export type EstimatorPackage = {
  slug: string;
  name: string;
  inverter_kw: number;
  panels: number;
  panel_watts: number;
  price_centavos: number;
  batteries: number;
  battery_ah: number;
};

export const ESTIMATOR_ASSUMPTIONS = { peakSunHours: 4.3, performanceRatio: 0.75, generationUsedFraction: 0.8, batteryVoltage: 51.2, usableBatteryFraction: 0.9, batteryDischargeEfficiency: 0.9, continuousGridImportWatts: 10 } as const;
export const EXTRA_BATTERY_PRICE = { min: 135000, max: 135000 } as const;

/** Indicative PV size before shading, based on total monthly electricity use. */
export function recommendedPackage<T extends EstimatorPackage>(bill: number, rate: number, options: T[]) {
  if (!(bill > 0) || !(rate > 0) || !options.length) return null;
  const dailyConsumption = bill / rate / 30;
  const target = dailyConsumption / (ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio);
  const sorted = [...options].sort((a, b) => (a.panels * a.panel_watts - b.panels * b.panel_watts) || (a.price_centavos - b.price_centavos));
  const capacity = (p: T) => p.panels * p.panel_watts / 1000;
  const match = sorted.find(p => capacity(p) >= target);
  return { package: match ?? sorted[sorted.length - 1], target, aboveRange: !match, belowRange: target < capacity(sorted[0]) };
}

/** Illustrative daily averages. A full starting battery has an unspecified charging source and cost. */
export function estimatePackage(bill: number, rate: number, daytimePercent: number, shadingPercent: number, selected: EstimatorPackage) {
  const daysPerMonth = 30;
  const monthlyConsumption = bill / rate;
  const dailyConsumption = monthlyConsumption / daysPerMonth;
  const pvCapacity = selected.panels * selected.panel_watts / 1000;
  const dailyGeneration = pvCapacity * ESTIMATOR_ASSUMPTIONS.peakSunHours * ESTIMATOR_ASSUMPTIONS.performanceRatio * (1 - shadingPercent / 100);
  const monthlyGeneration = dailyGeneration * daysPerMonth;
  const dailyGridImportKwh = ESTIMATOR_ASSUMPTIONS.continuousGridImportWatts / 1000 * 24;
  const assumedGridImportKwh = dailyGridImportKwh * daysPerMonth;
  const assumedGridImportCost = assumedGridImportKwh * rate;
  const dailyOffsettableConsumption = Math.max(0, dailyConsumption - dailyGridImportKwh);
  const dailyDaytimeUse = Math.min(dailyGeneration * ESTIMATOR_ASSUMPTIONS.generationUsedFraction, dailyOffsettableConsumption * daytimePercent / 100);
  const nominalBatteryKwh = selected.batteries * selected.battery_ah * ESTIMATOR_ASSUMPTIONS.batteryVoltage / 1000;
  const usableBatteryKwh = nominalBatteryKwh * ESTIMATOR_ASSUMPTIONS.usableBatteryFraction;
  const dailyEveningDemand = dailyOffsettableConsumption * (1 - daytimePercent / 100);
  // A full battery is assumed at the start of every evening. This is not an
  // estimate of solar charging: its source and costs are unknown and excluded.
  const dailyBatteryUse = Math.min(usableBatteryKwh * ESTIMATOR_ASSUMPTIONS.batteryDischargeEfficiency, dailyEveningDemand);
  const daytimeUse = dailyDaytimeUse * daysPerMonth;
  const batteryUse = dailyBatteryUse * daysPerMonth;
  const directSavings = daytimeUse * rate;
  const batterySavings = batteryUse * rate;
  const monthlySavings = directSavings + batterySavings;
  const estimatedMonthlyBill = Math.max(0, bill - monthlySavings);
  return { monthlyConsumption, dailyConsumption, pvCapacity, dailyGeneration, monthlyGeneration, dailyDaytimeUse, dailyBatteryUse, daytimeUse, batteryUse, nominalBatteryKwh, usableBatteryKwh, directSavings, batterySavings, assumedGridImportKwh, assumedGridImportCost, monthlySavings, estimatedMonthlyBill, annualSavings: monthlySavings * 12 };
}

/** Optimistic comparison only: charging energy and cost remain unknown. */
export function estimateExtraBattery(bill: number, rate: number, daytimePercent: number, shadingPercent: number, selected: EstimatorPackage) {
  const base = estimatePackage(bill, rate, daytimePercent, shadingPercent, selected);
  const extra = estimatePackage(bill, rate, daytimePercent, shadingPercent, { ...selected, batteries: selected.batteries + 1 });
  const additionalMonthlySavings = Math.max(0, extra.monthlySavings - base.monthlySavings);
  const additionalDailyEnergy = Math.max(0, extra.dailyBatteryUse - base.dailyBatteryUse);
  return {
    additionalDailyEnergy,
    additionalMonthlySavings,
    estimatedMonthlyBill: extra.estimatedMonthlyBill,
    paybackMinYears: additionalMonthlySavings > 0 ? EXTRA_BATTERY_PRICE.min / (additionalMonthlySavings * 12) : null,
    paybackMaxYears: additionalMonthlySavings > 0 ? EXTRA_BATTERY_PRICE.max / (additionalMonthlySavings * 12) : null,
  };
}
