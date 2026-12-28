import {describe,expect,it} from 'vitest';
import {editableCategoryTransition} from '../../src/lib/component-entry';
import {componentLabel} from '../../src/lib/component-label';
import {isAcBreakerComponent} from '../../src/lib/ac-breaker-options';

describe('master component maintenance',()=>{
 it('allows a miscategorized AC breaker to move to electrical protection',()=>{
  expect(editableCategoryTransition('Accessories','Electrical_Protection')).toBe(true);
  expect(isAcBreakerComponent({name:'AC MCCB 63 A',category:'Electrical_Protection'})).toBe(true);
 });
 it('prevents moving ordinary materials into structured equipment categories',()=>{
  expect(editableCategoryTransition('Accessories','Inverters')).toBe(false);
  expect(editableCategoryTransition('Batteries','Cables')).toBe(false);
  expect(editableCategoryTransition('Batteries','Batteries')).toBe(true);
 });
 it('shows a model once when it is available',()=>{
  expect(componentLabel('AC MCCB 63 A',null,'Electrical_Protection','ABC-63')).toBe('AC MCCB 63 A — ABC-63');
  expect(componentLabel('AC MCCB ABC-63',null,'Electrical_Protection','ABC-63')).toBe('AC MCCB ABC-63');
 });
});
