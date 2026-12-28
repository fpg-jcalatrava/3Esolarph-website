import {describe,it,expect} from 'vitest';
import {isAcBreakerSlot,isAcBreakerComponent} from '../../src/lib/ac-breaker-options';
describe('AC breaker selections',()=>{
 it('allows only AC MCB and MCCB protection entries',()=>{
  expect(isAcBreakerComponent({name:'AC MCB 40 A',category:'Electrical_Protection'})).toBe(true);
  expect(isAcBreakerComponent({name:'AC MCCB 63 A',category:'Electrical_Protection'})).toBe(true);
  expect(isAcBreakerComponent({name:'DC MCCB 160 A',category:'Electrical_Protection'})).toBe(false);
  expect(isAcBreakerComponent({name:'AC SPD',category:'Electrical_Protection'})).toBe(false);
  expect(isAcBreakerComponent({name:'AC MCCB 63 A',category:'Cables'})).toBe(false);
 });
 it('limits the rule to the two AC breaker slots',()=>{expect(isAcBreakerSlot('sixkw_ac_breaker')).toBe(true);expect(isAcBreakerSlot('sixkw_ac_mccb')).toBe(true);expect(isAcBreakerSlot('sixkw_dc_breaker')).toBe(false)});
});
