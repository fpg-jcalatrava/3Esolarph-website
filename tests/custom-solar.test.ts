import { describe, expect, it } from 'vitest';
import { assessUpgrade, explainRemainingGrid, nextPackageForCharging, panelsForFullRecharge, lowestBillUpgrade, systemPayback, estimateCustomSolar, maxAdditionalPanels, panelsForBattery, recommendNearestPackage, suggestCustomSolar, suggestEconomicUpgrade, suggestUpgradeForTarget, withinPvPlanningLimit } from '../src/lib/custom-solar';
import type { EstimatorPackage } from '../src/lib/solar';

const profile = { bill: 10000, rate: 16, daytimePercent: 20, shadingPercent: 10 };
const six = { panels: 10, panelWatts: 620, batteries: 1 };
const eight = { panels: 14, panelWatts: 620, batteries: 1 };

describe('custom solar energy balance', () => {
  it('charges the battery only from solar remaining after daytime use', () => {
    const result = estimateCustomSolar(profile, six);
    expect(result.dailyUse).toBeCloseTo(20.833333);
    expect(result.dailyGeneration).toBeCloseTo(17.9955);
    expect(result.directSolar).toBeCloseTo(4.118667);
    expect(result.batteryChargeInput).toBeCloseTo(result.dailyGeneration - result.directSolar);
    expect(result.batteryDelivered).toBeCloseTo(result.batteryChargeInput * 0.9 * 0.9);
    expect(result.directSolar + result.batteryChargeInput + result.unusedSolar).toBeCloseTo(result.dailyGeneration);
    expect(result.estimatedBill).toBeGreaterThan(0);
  });
  it('estimates a lower bill with more panels when a battery cannot fully charge', () => {
    const small = estimateCustomSolar(profile, six);
    const large = estimateCustomSolar(profile, eight);
    expect(large.batteryDelivered).toBeGreaterThan(small.batteryDelivered);
    expect(large.estimatedBill).toBeLessThan(small.estimatedBill);
  });
  it('does not create battery savings without spare solar or evening demand', () => {
    const noSolar = estimateCustomSolar({ ...profile, shadingPercent: 100 }, { ...six, batteries: 2 });
    expect(noSolar.batteryDelivered).toBe(0);
    expect(noSolar.estimatedBill).toBeCloseTo(profile.bill);
    const daytimeOnly = estimateCustomSolar({ ...profile, daytimePercent: 100 }, six);
    expect(daytimeOnly.batteryDelivered).toBe(0);
  });
  it('sizes enough batteries and panels to cover the assumed average day, apart from grid import', () => {
    const suggestion = suggestCustomSolar(profile);
    const result = estimateCustomSolar(profile, { ...suggestion, panelWatts: 650 });
    expect(suggestion.batteries).toBe(2);
    expect(result.dayGrid).toBeCloseTo(0);
    expect(result.nightGrid).toBeCloseTo(0);
    expect(result.gridDaily).toBeCloseTo(0.24);
    expect(result.estimatedBill).toBeCloseTo(115.2);
  });
  it('does not credit an extra battery when panels cannot charge it', () => {
    const one = estimateCustomSolar(profile, { ...six, panels: 4 });
    const two = estimateCustomSolar(profile, { ...six, panels: 4, batteries: 2 });
    expect(two.batteryDelivered).toBeCloseTo(one.batteryDelivered);
    expect(two.savings).toBeCloseTo(one.savings);
    expect(panelsForBattery(profile, 2, 620)).toBeGreaterThan(4);
  });
  it('bounds savings at the bill and handles bills below baseline import', () => {
    const result = estimateCustomSolar({ bill: 1, rate: 100, daytimePercent: 50, shadingPercent: 0 }, six);
    expect(result.estimatedBill).toBeCloseTo(1);
    expect(result.savings).toBe(0);
  });
  it('recommends the nearest listed array, then sizes upgrades against the bill target', () => {
    const packages: EstimatorPackage[] = [
      { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
      { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
      { slug:'10kw', name:'10 kW', inverter_kw:10, panels:18, panel_watts:620, batteries:1, battery_ah:314, price_centavos:49000000 },
    ];
    const recommendation = recommendNearestPackage(profile, packages);
    expect(recommendation?.pkg.slug).toBe('6kw');
    const selected = { panels: 14, panelWatts: 620, batteries: 1 };
    expect(estimateCustomSolar(profile, selected).estimatedBill).toBeGreaterThan(1000);
    const upgrade = suggestUpgradeForTarget(profile, selected);
    expect(upgrade).toEqual({ possible: true, extraPanels: 0, extraBatteries: 1 });
    expect(estimateCustomSolar(profile, { ...selected, batteries: 2 }).estimatedBill).toBeLessThanOrEqual(1000);
  });
  it('keeps the starting package stable across usage profiles while recalculating bill and battery needs', () => {
    const packages: EstimatorPackage[] = [
      { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
      { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
    ];
    const balanced = { ...profile, daytimePercent: 50 };
    const evening = { ...profile, daytimePercent: 20 };
    expect(recommendNearestPackage(balanced, packages)?.pkg.slug).toBe('6kw');
    expect(recommendNearestPackage(evening, packages)?.pkg.slug).toBe('6kw');
    expect(estimateCustomSolar(balanced, eight).estimatedBill).toBeCloseTo(115.2);
    expect(estimateCustomSolar(evening, eight).estimatedBill).toBeCloseTo(1772.38016);
    expect(suggestUpgradeForTarget(evening, eight)).toEqual({ possible: true, extraPanels: 0, extraBatteries: 1 });
  });
  it('prefers the 6 kW package with three additional panels over the more expensive 8 kW package', () => {
    const packages: EstimatorPackage[] = [
      { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
      { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
    ];
    const balanced = { ...profile, daytimePercent: 50 };
    const result = recommendNearestPackage(balanced, packages);
    expect(result?.pkg.slug).toBe('6kw');
    expect(result?.extraPanels).toBe(3);
    expect(result?.extraBatteries).toBe(0);
    expect(estimateCustomSolar(balanced, { panels:13, panelWatts:620, batteries:1 }).estimatedBill).toBeCloseTo(estimateCustomSolar(balanced, eight).estimatedBill);
    expect(350000 + 3 * 8000).toBeLessThan(430000);
  });
  it('evaluates panel-only upgrades independently of the target bill for both usage profiles', () => {
    const balanced = suggestEconomicUpgrade({ ...profile, daytimePercent: 50 }, six, 8000, 135000, 135000);
    const evening = suggestEconomicUpgrade({ ...profile, daytimePercent: 20 }, six, 8000, 135000, 135000);
    expect(balanced?.extraPanels).toBe(3);
    expect(balanced?.extraBatteries).toBe(0);
    expect(evening?.extraPanels).toBe(1);
    expect(evening?.extraBatteries).toBe(0);
    expect(evening?.paybackMax).toBeLessThan(3.5);
  });
  it('does not recommend an uneconomic battery when the existing array is already adequate', () => {
    expect(suggestEconomicUpgrade(profile, eight, 8000, 135000, 135000)).toBeNull();
  });
  it('limits the 6 kW and 8 kW packages to Deye reference PV input ratings', () => {
    expect(maxAdditionalPanels(6, six)).toBe(5);
    expect(withinPvPlanningLimit(6, { ...six, panels: 15 })).toBe(true);
    expect(withinPvPlanningLimit(6, { ...six, panels: 16 })).toBe(false);
    expect(maxAdditionalPanels(8, eight)).toBe(6);
  });
  it('respects the panel limit in economic upgrades even if the best unrestricted result is larger', () => {
    const busy = { ...profile, bill: 25000, daytimePercent: 50 };
    const limit = maxAdditionalPanels(6, six);
    const upgrade = suggestEconomicUpgrade(busy, six, 8000, 135000, 135000, limit);
    expect(upgrade).not.toBeNull();
    expect(upgrade!.extraPanels).toBeLessThanOrEqual(limit);
    expect(withinPvPlanningLimit(6, { ...six, panels: six.panels + upgrade!.extraPanels })).toBe(true);
    expect(suggestUpgradeForTarget(busy, six, 1000, limit)).toMatchObject({ possible: false, reason: 'panel-limit' });
  });
  it('does not recommend listed packages that already exceed the planning limit', () => {
    const packages: EstimatorPackage[] = [
      { slug:'too-much-pv', name:'Oversized PV', inverter_kw:6, panels:18, panel_watts:620, batteries:1, battery_ah:314, price_centavos:30000000 },
      { slug:'valid', name:'Valid', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
    ];
    expect(recommendNearestPackage(profile, packages)?.pkg.slug).toBe('valid');
    expect(recommendNearestPackage(profile, packages.slice(0, 1))).toBeNull();
  });
  it('prefers the cheaper package when both reach the target for an 8000 peso bill', () => {
    const packages: EstimatorPackage[] = [
      { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
      { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
    ];
    const input = { bill:8000, rate:16, daytimePercent:50, shadingPercent:10 };
    const recommendation = recommendNearestPackage(input, packages);
    expect(recommendation?.pkg.slug).toBe('6kw');
    expect(estimateCustomSolar(input, { panels:10, panelWatts:620, batteries:1 }).estimatedBill).toBeLessThan(1000);
  });
  it('uses incremental payback and the full cost range at the 3.5-year boundary', () => {
    expect(assessUpgrade(42000, 42000, 1000).recommended).toBe(true);
    expect(assessUpgrade(42000, 42001, 1000).recommended).toBe(false);
    expect(assessUpgrade(10000, 10000, 0).paybackMax).toBeNull();
    expect(assessUpgrade(0, 0, 1000).recommended).toBe(false);
  });
  it('does not promote the 8 kW package for a 9000 peso bill when its incremental payback exceeds 3.5 years', () => {
    const packages: EstimatorPackage[] = [
      { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
      { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
    ];
    const input = { bill:9000, rate:16, daytimePercent:50, shadingPercent:10 };
    expect(recommendNearestPackage(input, packages)?.pkg.slug).toBe('6kw');
    const base = estimateCustomSolar(input, { panels:10, panelWatts:620, batteries:1 });
    const upgrade = estimateCustomSolar(input, { panels:14, panelWatts:620, batteries:1 });
    expect(assessUpgrade(80000, 80000, base.estimatedBill - upgrade.estimatedBill).paybackMax).toBeGreaterThan(6);
  });
  it('can recommend a larger package when the incremental payback qualifies', () => {
    const packages: EstimatorPackage[] = [
      { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
      { slug:'upgrade', name:'Upgrade', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:36000000 },
    ];
    const input = { bill:9000, rate:16, daytimePercent:50, shadingPercent:10 };
    expect(recommendNearestPackage(input, packages)?.pkg.slug).toBe('upgrade');
  });
  it('adds enough panels as well as batteries when the selected package has little generation', () => {
    const base = { panels: 4, panelWatts: 620, batteries: 1 };
    const upgrade = suggestUpgradeForTarget(profile, base);
    expect(upgrade.extraPanels).toBeGreaterThan(0);
    expect(upgrade.extraBatteries).toBeGreaterThan(0);
    const configured = { ...base, panels: base.panels + upgrade.extraPanels, batteries: base.batteries + upgrade.extraBatteries };
    expect(estimateCustomSolar(profile, configured).estimatedBill).toBeLessThanOrEqual(1000 + 1e-8);
  });
  it('does not claim the target is reachable when the grid baseline alone exceeds it', () => {
    expect(suggestUpgradeForTarget({ ...profile, rate: 100 }, six, 100).possible).toBe(false);
  });
  it('reaches the target for different usage profiles when the recommendation is possible', () => {
    for (const bill of [2000, 5000, 10000, 25000, 60000]) {
      for (const daytimePercent of [20, 50, 70]) {
        for (const shadingPercent of [0, 10, 30]) {
          const input = { bill, rate: 16, daytimePercent, shadingPercent };
          const upgrade = suggestUpgradeForTarget(input, six);
          const system = { ...six, panels: six.panels + upgrade.extraPanels, batteries: six.batteries + upgrade.extraBatteries };
          expect(estimateCustomSolar(input, system).estimatedBill).toBeLessThanOrEqual(1000 + 1e-7);
        }
      }
    }
  });
});


describe('whole-system payback', () => {
  it('uses the package plus upgrade cost and savings from the original bill', () => {
    const result = systemPayback(10000, 115.2, 372500, 372500);
    expect(result?.minYears).toBeCloseTo(3.1401, 3);
    expect(result?.maxYears).toBe(result?.minYears);
  });
  it('returns a range for battery pricing and no payback without savings', () => {
    const result = systemPayback(10000, 2000, 480000, 490000);
    expect(result?.minYears).toBe(5);
    expect(result?.maxYears).toBeCloseTo(490000 / 96000);
    expect(systemPayback(10000, 10000, 350000, 350000)).toBeNull();
  });
});

describe('lowest-bill package comparison', () => {
  const packages: EstimatorPackage[] = [
    { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
    { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
    { slug:'10kw', name:'10 kW', inverter_kw:10, panels:18, panel_watts:620, batteries:1, battery_ah:314, price_centavos:49000000 },
    { slug:'12kw', name:'12 kW', inverter_kw:12, panels:24, panel_watts:620, batteries:2, battery_ah:314, price_centavos:69500000 },
  ];
  it('chooses the smaller package and additions when they reach the same bill for less', () => {
    const input = { bill:10000, rate:16, daytimePercent:50, shadingPercent:10 };
    const result = recommendNearestPackage(input, packages);
    expect(result).toMatchObject({ extraPanels:3, extraBatteries:0, costMax:374000 });
    expect(result?.pkg.slug).toBe('6kw');
    expect(result?.estimatedBill).toBeCloseTo(115.2);
  });
  it('can choose a larger package when the smallest cannot match its bill', () => {
    const input = { bill:25000, rate:16, daytimePercent:50, shadingPercent:10 };
    const best = recommendNearestPackage(input, packages)!;
    const small = recommendNearestPackage(input, packages.slice(0, 1))!;
    expect(best.pkg.slug).not.toBe('6kw');
    expect(best.estimatedBill).toBeLessThan(small.estimatedBill);
    expect(best.estimatedBill).toBeLessThan(2000);
  });
  it('selects the lower 10-year cost for the 12000 evening-use example', () => {
    const input = { bill:12000, rate:16, daytimePercent:20, shadingPercent:10 };
    const best = recommendNearestPackage(input, packages)!;
    expect(best.pkg.slug).toBe('8kw');
    expect(best.extraPanels).toBe(3);
    expect(best.extraBatteries).toBe(1);
    expect(best.estimatedBill).toBeCloseTo(115.2);
    expect(best.costMax + best.estimatedBill * 120).toBeCloseTo(602824);
    const alternative = estimateCustomSolar(input, { panels:12, panelWatts:620, batteries:1 });
    expect(best.costMax + best.estimatedBill * 120).toBeLessThan(366000 + alternative.estimatedBill * 120);
  });
  it('compares the next inverter at 15000 and offers the two-battery configuration within its limit', () => {
    const input = { bill:15000, rate:16, daytimePercent:50, shadingPercent:10 };
    const best = recommendNearestPackage(input, packages)!;
    expect(best.pkg.slug).toBe('8kw');
    expect(best.pkg.panels + best.extraPanels).toBe(18);
    expect(best.estimatedBill).toBeCloseTo(1306.94016);
    const option = lowestBillUpgrade(input, { panels:18, panelWatts:620, batteries:1 }, 8)!;
    expect(option.extraPanels).toBe(2);
    expect(option.extraBatteries).toBe(1);
    expect(option.estimatedBill).toBeCloseTo(115.2);
    expect(option.costMax).toBe(151000);
  });
  it('does not recommend a costly battery to save only a little more on a 13000 bill', () => {
    const input = { bill:13000, rate:16, daytimePercent:50, shadingPercent:10 };
    const best = recommendNearestPackage(input, packages)!;
    expect(best.pkg.slug).toBe('8kw');
    expect(best.extraPanels).toBe(3);
    expect(best.extraBatteries).toBe(0);
    expect(best.estimatedBill).toBeCloseTo(306.94016, 4);
    const withBattery = estimateCustomSolar(input, { panels:17, panelWatts:620, batteries:2 });
    expect(assessUpgrade(135000, 135000, best.estimatedBill - withBattery.estimatedBill).paybackMin).toBeGreaterThan(50);
  });
  it('accounts for evening demand and the energy needed to charge added batteries', () => {
    const input = { bill:10000, rate:16, daytimePercent:20, shadingPercent:10 };
    const result = recommendNearestPackage(input, packages)!;
    expect(result.pkg.batteries + result.extraBatteries).toBeGreaterThanOrEqual(2);
    expect(result.estimatedBill).toBeCloseTo(115.2);
    const actual = estimateCustomSolar(input, { panels:result.pkg.panels + result.extraPanels, panelWatts:result.pkg.panel_watts, batteries:result.pkg.batteries + result.extraBatteries });
    expect(actual.estimatedBill).toBeCloseTo(result.estimatedBill);
  });
});


describe('6 kW package with two added panels and a battery', () => {
  it('limits the added battery to the solar remaining after daytime loads', () => {
    const input = { bill:10000, rate:16, daytimePercent:20, shadingPercent:10 };
    const one = estimateCustomSolar(input, { panels:12, panelWatts:620, batteries:1 });
    const two = estimateCustomSolar(input, { panels:12, panelWatts:620, batteries:2 });
    expect(two.dailyGeneration).toBeCloseTo(21.5946);
    expect(two.solarRemaining).toBeCloseTo(17.475933);
    expect(two.batteryChargeInput).toBeCloseTo(two.solarRemaining);
    expect(two.batteryChargeInput).toBeLessThan(two.batteryCapacity / 0.9);
    expect(two.batteryDelivered).toBeCloseTo(14.155506);
    expect(two.batteryDelivered).toBeLessThan(two.nightDemand);
    expect(two.batteryDelivered).toBeGreaterThan(one.batteryDelivered);
  });
});


describe('optional lowest-bill upgrade', () => {
  it('finds the cheapest additions that reach the grid-import floor', () => {
    const input = { bill:13000, rate:16, daytimePercent:50, shadingPercent:10 };
    const system = { panels:17, panelWatts:620, batteries:1 };
    const option = lowestBillUpgrade(input, system, 8)!;
    expect(option.extraPanels).toBe(0);
    expect(option.extraBatteries).toBe(1);
    expect(option.costMin).toBe(135000);
    expect(option.costMax).toBe(135000);
    expect(option.estimatedBill).toBeCloseTo(115.2);
    expect(option.reachesGridFloor).toBe(true);
    expect(assessUpgrade(option.costMin, option.costMax, option.monthlySavings).recommended).toBe(false);
  });
  it('accounts for each remaining electricity bill in system and upgrade payback', () => {
    const input = { bill:12000, rate:16, daytimePercent:20, shadingPercent:10 };
    const current = { panels:14, panelWatts:620, batteries:1 };
    const currentBill = estimateCustomSolar(input, current).estimatedBill;
    const option = lowestBillUpgrade(input, current, 8)!;
    expect(currentBill).toBeCloseTo(3372.38016);
    expect(option.estimatedBill).toBeCloseTo(115.2);
    expect(option.monthlySavings).toBeCloseTo(currentBill - option.estimatedBill);
    const incremental = assessUpgrade(option.costMin, option.costMax, option.monthlySavings);
    expect(incremental.paybackMin).toBeCloseTo(159000 / (3257.18016 * 12), 3);
    expect(incremental.paybackMax).toBeCloseTo(159000 / (3257.18016 * 12), 3);
    const original = systemPayback(12000, currentBill, 430000, 430000)!;
    const upgraded = systemPayback(12000, option.estimatedBill, 589000, 589000)!;
    expect(original.minYears).toBeCloseTo(430000 / ((12000 - currentBill) * 12));
    expect(upgraded.minYears).toBeCloseTo(589000 / ((12000 - option.estimatedBill) * 12));
  });
  it('reports when the inverter planning limit prevents reaching the floor', () => {
    const input = { bill:30000, rate:16, daytimePercent:50, shadingPercent:10 };
    const system = { panels:10, panelWatts:620, batteries:1 };
    const option = lowestBillUpgrade(input, system, 6)!;
    expect(option.extraPanels).toBeLessThanOrEqual(5);
    expect(option.reachesGridFloor).toBe(false);
    expect(option.estimatedBill).toBeGreaterThan(115.2);
  });
  it('returns no option when no component addition reduces the bill', () => {
    const input = { bill:10000, rate:16, daytimePercent:50, shadingPercent:10 };
    expect(lowestBillUpgrade(input, { panels:13, panelWatts:620, batteries:1 }, 6)).toBeNull();
  });
});


describe('panel sizing for a full usable battery recharge', () => {
  it('sizes for daytime use and replenishing two depleted batteries, including charging losses', () => {
    const input = { bill:10000, rate:16, daytimePercent:20, shadingPercent:10 };
    const panels = panelsForFullRecharge(input, 2, 620)!;
    const result = estimateCustomSolar(input, { panels, panelWatts:620, batteries:2 });
    expect(panels).toBe(21);
    expect(result.solarRemaining).toBeGreaterThanOrEqual(result.batteryCapacity / 0.9);
    expect(estimateCustomSolar(input, { panels:panels - 1, panelWatts:620, batteries:2 }).solarRemaining).toBeLessThan(result.batteryCapacity / 0.9);
    expect(panels).toBeGreaterThan(10 + maxAdditionalPanels(6, six));
  });
  it('returns no sizing when generation is unavailable', () => {
    expect(panelsForFullRecharge({ ...profile, shadingPercent:100 }, 2, 620)).toBeNull();
  });
});

describe('a battery needs surplus solar to reduce the bill', () => {
  it('does not credit a second battery for a 15000 balanced-use bill when 15 panels have no charging surplus', () => {
    const input = { bill:15000, rate:16, daytimePercent:50, shadingPercent:10 };
    const one = estimateCustomSolar(input, { panels:15, panelWatts:620, batteries:1 });
    const two = estimateCustomSolar(input, { panels:15, panelWatts:620, batteries:2 });
    expect(one.solarRemaining).toBeCloseTo(11.48825);
    expect(one.batteryChargeInput).toBeCloseTo(one.solarRemaining);
    expect(two.batteryChargeInput).toBeCloseTo(one.batteryChargeInput);
    expect(two.estimatedBill).toBeCloseTo(one.estimatedBill);
    expect(maxAdditionalPanels(6, { panels:15, panelWatts:620, batteries:1 })).toBe(0);
  });
});


describe('larger package for battery charging', () => {
  const packages: EstimatorPackage[] = [
    { slug:'6kw', name:'6 kW', inverter_kw:6, panels:10, panel_watts:620, batteries:1, battery_ah:314, price_centavos:35000000 },
    { slug:'8kw', name:'8 kW', inverter_kw:8, panels:14, panel_watts:620, batteries:1, battery_ah:314, price_centavos:43000000 },
    { slug:'10kw', name:'10 kW', inverter_kw:10, panels:18, panel_watts:620, batteries:1, battery_ah:314, price_centavos:49000000 },
  ];
  it('offers the 8 kW package for 15000 balanced use with two batteries and 20 panels', () => {
    const input = { bill:15000, rate:16, daytimePercent:50, shadingPercent:10 };
    const result = nextPackageForCharging(input, { panels:15, panelWatts:620, batteries:2 }, 6, packages)!;
    expect(result.pkg.slug).toBe('8kw');
    expect(result.system).toEqual({ panels:20, panelWatts:620, batteries:2 });
    expect(result.costMin).toBe(613000);
    expect(result.estimate.estimatedBill).toBeCloseTo(115.2);
    expect(result.estimate.solarRemaining).toBeLessThan(result.estimate.batteryCapacity / 0.9);
  });
  it('does not offer another package when current panels already meet evening needs', () => {
    const input = { bill:10000, rate:16, daytimePercent:50, shadingPercent:10 };
    expect(nextPackageForCharging(input, { panels:15, panelWatts:620, batteries:2 }, 6, packages)).toBeNull();
  });
  it('does not invent a package when none meets the planning limit', () => {
    const input = { bill:50000, rate:16, daytimePercent:50, shadingPercent:10 };
    expect(nextPackageForCharging(input, { panels:15, panelWatts:620, batteries:2 }, 6, packages)).toBeNull();
  });
});


describe('explaining the remaining grid bill', () => {
  it('identifies limited solar for charging and storage for a balanced 15000 bill', () => {
    const p = { bill:15000, rate:16, daytimePercent:50, shadingPercent:10 };
    const result = estimateCustomSolar(p, { panels:18, panelWatts:620, batteries:1 });
    expect(explainRemainingGrid(result)).toEqual({ daytimeShortfall:false, eveningShortfall:true, insufficientChargingEnergy:true, insufficientBatteryCapacity:true });
  });
  it('identifies lack of charging solar separately from storage capacity', () => {
    const p = { bill:15000, rate:16, daytimePercent:50, shadingPercent:10 };
    const result = estimateCustomSolar(p, { panels:15, panelWatts:620, batteries:2 });
    expect(explainRemainingGrid(result)).toEqual({ daytimeShortfall:false, eveningShortfall:true, insufficientChargingEnergy:true, insufficientBatteryCapacity:false });
  });
  it('does not claim daytime or evening shortfalls at the grid-import floor', () => {
    const p = { bill:10000, rate:16, daytimePercent:50, shadingPercent:10 };
    const result = estimateCustomSolar(p, { panels:13, panelWatts:620, batteries:1 });
    expect(explainRemainingGrid(result)).toEqual({ daytimeShortfall:false, eveningShortfall:false, insufficientChargingEnergy:false, insufficientBatteryCapacity:false });
  });
});
