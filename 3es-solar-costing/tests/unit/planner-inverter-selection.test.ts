import {describe,it,expect} from 'vitest';
import {isSameSizeHybrid} from '../../src/lib/planner-inverter-selection';
describe('proposal inverter size restriction',()=>{
 it('allows a same-size hybrid and rejects other sizes and types',()=>{
  const original={kw:6};expect(isSameSizeHybrid(original,{category:'Inverters',type:'Hybrid',kw:6})).toBe(true);
  expect(isSameSizeHybrid(original,{category:'Inverters',type:'Hybrid',kw:8})).toBe(false);
  expect(isSameSizeHybrid(original,{category:'Inverters',type:'Grid-tied',kw:6})).toBe(false);
  expect(isSameSizeHybrid(undefined,{category:'Inverters',type:'Hybrid',kw:6})).toBe(false);
 });
});
