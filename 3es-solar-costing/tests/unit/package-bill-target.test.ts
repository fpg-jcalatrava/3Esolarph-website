import {describe,it,expect} from 'vitest';
import {illustrativeBalancedBill} from '../../src/lib/package-bill-target';
import {energyEstimate} from '../../src/lib/solar-planner';
describe('illustrative balanced bill',()=>{
 it('uses available solar and battery energy without double counting charging',()=>{const bill=illustrativeBalancedBill(10,1,16.0768)!;expect(bill).toBe(9000);const result=energyEstimate({bill,rate:16,daytime:50,shade:10,sun:4.5,performance:85},10,620,1,16.0768);expect(result.bill).toBeCloseTo(115.2)});
 it('reflects a limiting battery and increases when battery storage is expanded',()=>{const one=illustrativeBalancedBill(24,1,16)!;const two=illustrativeBalancedBill(24,2,16)!;expect(two).toBeGreaterThan(one);expect(illustrativeBalancedBill(10,0,16)).toBeNull()});
 it('rejects invalid component data',()=>{expect(illustrativeBalancedBill(0,1,16)).toBeNull();expect(illustrativeBalancedBill(10,1,NaN)).toBeNull()});
});

describe('illustrative payback across package variations',()=>{
 for(const panels of [10,16,18,24,27])for(const batteries of [1,2,3])it(`keeps the example bill near modeled baseline for ${panels} panels and ${batteries} batteries`,()=>{
  const example=illustrativeBalancedBill(panels,batteries,16);
  expect(example).not.toBeNull();
  const energy=energyEstimate({bill:example!,rate:16,daytime:50,shade:10,sun:4.5,performance:85},panels,620,batteries,16);
  expect(energy.bill).toBeCloseTo(115.2,2);expect(energy.savings).toBeCloseTo(example!-energy.bill,8);expect(energy.savings).toBeGreaterThan(0);
 });
 it('reflects battery constraints and never estimates an example without valid storage',()=>{expect(illustrativeBalancedBill(24,2,16)!).toBeGreaterThan(illustrativeBalancedBill(24,1,16)!);expect(illustrativeBalancedBill(10,0,0)).toBeNull();expect(illustrativeBalancedBill(10,1,0)).toBeNull()});
});
