import {describe,it,expect} from 'vitest';
import {batteryCapacityKwh,illustrativeSolarEstimate} from '../../src/lib/proposal-solar-estimate';
import {illustrativeBalancedBill,illustrativeProfile} from '../../src/lib/package-bill-target';
import {energyEstimate} from '../../src/lib/solar-planner';

describe('proposal solar estimate',()=>{
 it('builds the same labelled example Review Proposal uses when no bill was saved',()=>{
  const estimate=illustrativeSolarEstimate(6200,1,16.08)!;
  const bill=illustrativeBalancedBill(1,1,16.08,6200)!;
  const result=energyEstimate({...illustrativeProfile,bill},1,6200,1,16.08);
  expect(estimate.illustrative).toBe(true);
  expect(estimate.bill).toBe(bill);
  expect(estimate.bill).toBe(9000);
  expect(estimate.estimatedBill).toBeCloseTo(result.bill);
  expect(estimate.monthlySavings).toBeCloseTo(result.savings);
  expect(estimate.rate).toBe(16);
  expect(estimate.daytime).toBe(50);
  expect(estimate.sun).toBe(4.5);
  expect(estimate.performance).toBe(85);
  expect(estimate.shade).toBe(10);
 });
 it('does not invent an example without battery capacity or panel watts',()=>{
  expect(illustrativeSolarEstimate(6200,0,16.08)).toBeNull();
  expect(illustrativeSolarEstimate(6200,1,0)).toBeNull();
  expect(illustrativeSolarEstimate(undefined,1,16.08)).toBeNull();
  expect(illustrativeSolarEstimate(6200,1,undefined)).toBeNull();
 });
 it('reads maintained battery capacity from catalog details',()=>{
  expect(batteryCapacityKwh({nominalKwh:16.08,ah:314,voltage:51.2})).toBe(16.08);
  expect(batteryCapacityKwh({ah:314,voltage:51.2})).toBeCloseTo(16.0768);
  expect(batteryCapacityKwh({})).toBe(0);
 });
});
