import { describe, it, expect } from 'vitest';
import { estimatePackage, estimateExtraBattery, recommendedPackage, type EstimatorPackage } from '../src/lib/solar';
const small: EstimatorPackage = {slug:'small',name:'Small',inverter_kw:6,panels:10,panel_watts:620,batteries:1,battery_ah:314,price_centavos:35000000};
const larger: EstimatorPackage = {slug:'large',name:'Large',inverter_kw:10,panels:18,panel_watts:620,batteries:1,battery_ah:314,price_centavos:49000000};
const plus: EstimatorPackage = {...larger,slug:'plus',batteries:2,price_centavos:64500000};
describe('package-based solar estimate', () => {
  it('recommends the smallest suitable PV capacity and the cheaper option when capacities match', () => {
    expect(recommendedPackage(9000, 12, [plus, small, larger])?.package.slug).toBe('large');
  });
  it('flags usage outside the available package range', () => {
    expect(recommendedPackage(500, 12, [small, larger])?.belowRange).toBe(true);
    expect(recommendedPackage(100000, 12, [small, larger])?.aboveRange).toBe(true);
    expect(recommendedPackage(5000, 12, [])).toBeNull();
  });
  it('estimates daily generation and evening use with a full battery assumed', () => {
    const result = estimatePackage(12000, 12, 50, 0, small);
    expect(result.monthlyGeneration).toBeCloseTo(599.85);
    expect(result.daytimeUse).toBeCloseTo(479.88);
    expect(result.dailyGeneration).toBeCloseTo(19.995);
    expect(result.dailyDaytimeUse).toBeCloseTo(15.996);
    expect(result.dailyBatteryUse).toBeCloseTo(13.022208);
    expect(result.batteryUse).toBeCloseTo(390.66624);
    expect(result.monthlySavings).toBeCloseTo(10446.55488);
    expect(result.estimatedMonthlyBill).toBeCloseTo(1553.44512);
    expect(result.annualSavings).toBeCloseTo(125358.65856);
    expect(result.nominalBatteryKwh).toBeCloseTo(16.0768);
  });
  it('caps savings at the bill and battery usage at evening demand', () => {
    const result = estimatePackage(1000, 10, 30, 0, small);
    expect(result.batteryUse).toBeCloseTo(64.96);
    expect(result.monthlySavings).toBeCloseTo(928);
    expect(result.estimatedMonthlyBill).toBeCloseTo(72);
    expect(result.directSavings + result.batterySavings).toBeCloseTo(result.monthlySavings);
  });
  it('can use more stored solar with two batteries when solar and evening demand allow it', () => {
    const one = estimatePackage(12000, 12, 30, 0, larger);
    const two = estimatePackage(12000, 12, 30, 0, plus);
    expect(two.nominalBatteryKwh).toBeCloseTo(one.nominalBatteryKwh * 2);
    expect(two.batterySavings).toBeGreaterThan(one.batterySavings);
    expect(one.batteryUse).toBeLessThanOrEqual(one.usableBatteryKwh * 30);
    expect(two.batteryUse).toBeLessThanOrEqual(two.monthlyConsumption * 0.7);
  });
  it('does not reduce daytime solar savings when comparing a larger PV package', () => {
    const medium = {...small, slug:'medium', panels:14};
    const six = estimatePackage(6000, 12, 50, 10, small);
    const eight = estimatePackage(6000, 12, 50, 10, medium);
    expect(eight.directSavings).toBeGreaterThanOrEqual(six.directSavings);
    expect(eight.monthlySavings).toBeGreaterThanOrEqual(six.monthlySavings);
    expect(eight.directSavings + eight.batterySavings).toBeCloseTo(eight.monthlySavings);
  });
  it('accounts for 10 W continuous grid import and never produces negative savings', () => {
    const result = estimatePackage(1000, 10, 30, 0, small);
    expect(result.assumedGridImportKwh).toBeCloseTo(7.2);
    expect(result.assumedGridImportCost).toBeCloseTo(72);
    expect(result.monthlySavings).toBeCloseTo(928);
    expect(estimatePackage(1, 100, 50, 0, small).monthlySavings).toBe(0);
  });
  it('shows the assumed full battery even without solar but not without evening demand', () => {
    const noSolar = estimatePackage(12000, 12, 50, 100, small);
    expect(noSolar.dailyGeneration).toBe(0);
    expect(noSolar.batterySavings).toBeGreaterThan(0);
    expect(estimatePackage(12000, 12, 100, 0, small).batterySavings).toBe(0);
  });
  it('shows less generation with shade', () => {
    expect(estimatePackage(12000, 12, 70, 30, small).monthlyGeneration).toBeLessThan(estimatePackage(12000, 12, 70, 0, small).monthlyGeneration);
  });
  it('calculates extra battery payback only from additional evening savings', () => {
    const base = estimatePackage(16000, 16, 20, 10, small);
    const extra = estimateExtraBattery(16000, 16, 20, 10, small);
    const withExtra = estimatePackage(16000, 16, 20, 10, { ...small, batteries: 2 });
    expect(extra.additionalMonthlySavings).toBeCloseTo(withExtra.monthlySavings - base.monthlySavings);
    expect(extra.paybackMinYears).toBeCloseTo(135000 / (extra.additionalMonthlySavings * 12));
    expect(extra.paybackMaxYears).toBeCloseTo(135000 / (extra.additionalMonthlySavings * 12));
    expect(extra.estimatedMonthlyBill).toBeCloseTo(withExtra.estimatedMonthlyBill);
  });
  it('does not claim a payback when an extra battery cannot offset evening demand', () => {
    const result = estimateExtraBattery(1000, 16, 20, 10, small);
    expect(result.additionalMonthlySavings).toBe(0);
    expect(result.paybackMinYears).toBeNull();
    expect(result.paybackMaxYears).toBeNull();
  });
});
