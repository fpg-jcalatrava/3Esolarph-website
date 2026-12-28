import {describe,expect,it} from 'vitest';
import {applyStringMaterials,stringMaterialQuantities} from '../../src/lib/string-materials';
describe('PV string material allowances',()=>{
 it('calculates 25 meters and one of each protection device per string',()=>{expect(stringMaterialQuantities(3)).toEqual({sixkw_pvcable:'75',sixkw_dc_breaker:'3',sixkw_dc_spd:'3',sixkw_pvconn:'3'});expect(stringMaterialQuantities(1)).toEqual({sixkw_pvcable:'25',sixkw_dc_breaker:'1',sixkw_dc_spd:'1',sixkw_pvconn:'1'})});
 it('updates string items while preserving other material quantities and prices',()=>{const rows=[{id:'sixkw_pvcable',qty:'50',price:'145'},{id:'sixkw_dc_breaker',qty:'2',price:'500'},{id:'sixkw_dc_spd',qty:'2',price:'1000'},{id:'sixkw_pvconn',qty:'4',price:'120'},{id:'sixkw_rail',qty:'12',price:'550'}];expect(applyStringMaterials(rows,3)).toEqual([{...rows[0],qty:'75'},{...rows[1],qty:'3'},{...rows[2],qty:'3'},{...rows[3],qty:'3'},rows[4]])});
 it('rejects invalid string counts',()=>{expect(()=>stringMaterialQuantities(0)).toThrow();expect(()=>stringMaterialQuantities(7)).toThrow()});
});

it('preserves separate PV conductors and does not add a combined cable when strings change',()=>{
 const rows=[{id:'sixkw_pvcable',qty:'50',price:'145'},{id:'sixkw_pv_positive',qty:'30',price:'70'},{id:'sixkw_pv_negative',qty:'30',price:'70'},{id:'sixkw_dc_breaker',qty:'2',price:'1000'}];
 const result=applyStringMaterials(rows,3);
 expect(result.find(row=>row.id==='sixkw_pvcable')?.qty).toBe('0');
 expect(result.find(row=>row.id==='sixkw_pv_positive')?.qty).toBe('30');
 expect(result.find(row=>row.id==='sixkw_dc_breaker')?.qty).toBe('3');
});
