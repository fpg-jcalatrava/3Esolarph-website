import {describe,expect,it} from 'vitest';
import {showPackageMaterial} from '../../src/lib/package-material-visibility';
describe('package material cleanup',()=>{
 it('hides only combined cable rows with zero quantity',()=>{
  expect(showPackageMaterial('sixkw_pvcable','0')).toBe(false);
  expect(showPackageMaterial('sixkw_grid_wire','0.00')).toBe(false);
  expect(showPackageMaterial('sixkw_pv_positive','0')).toBe(true);
  expect(showPackageMaterial('sixkw_ac_breaker','0')).toBe(true);
 });
 it('keeps legacy cable quantities visible when they may affect costs',()=>{
  expect(showPackageMaterial('sixkw_pvcable','75')).toBe(true);
  expect(showPackageMaterial('sixkw_grid_wire','50')).toBe(true);
  expect(showPackageMaterial('sixkw_pvcable','invalid')).toBe(true);
 });
});
