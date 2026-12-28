import {describe,it,expect} from 'vitest';
import {updateBatteryMaterials} from '../../src/lib/battery-materials';
const base=[{id:'sixkw_battery',qty:'1',price:'118000'},{id:'sixkw_battery_cable',qty:'3',price:'650'},{id:'sixkw_battery_lugs',qty:'1',price:'300'},{id:'sixkw_battery_protection',qty:'1',price:'2000'},{id:'sixkw_rail',qty:'12',price:'550'}];
describe('battery connection allowances',()=>{
 it('scales cable, lugs and protection when adding a battery',()=>{const result=updateBatteryMaterials(base,base,1,2);expect(result.find(row=>row.id==='sixkw_battery_cable')?.qty).toBe('6');expect(result.find(row=>row.id==='sixkw_battery_lugs')?.qty).toBe('2');expect(result.find(row=>row.id==='sixkw_battery_protection')?.qty).toBe('2');expect(result.find(row=>row.id==='sixkw_rail')?.qty).toBe('12')});
 it('zeroes battery-specific allowances when no batteries remain',()=>{const result=updateBatteryMaterials(base,base,1,0);for(const id of ['sixkw_battery_cable','sixkw_battery_lugs','sixkw_battery_protection'])expect(result.find(row=>row.id===id)?.qty).toBe('0')});
 it('preserves project-specific quantities when adding the package allowance',()=>{const changed=base.map(row=>row.id==='sixkw_battery_cable'?{...row,qty:'5'}:row);expect(updateBatteryMaterials(changed,base,1,2).find(row=>row.id==='sixkw_battery_cable')?.qty).toBe('8')});
 it('uses the saved two-battery package allowance proportionally',()=>{const configured=base.map(row=>row.id==='sixkw_battery'?{...row,qty:'2'}:row.id==='sixkw_battery_cable'?{...row,qty:'8'}:row.id==='sixkw_battery_lugs'||row.id==='sixkw_battery_protection'?{...row,qty:'2'}:row);expect(updateBatteryMaterials(configured,configured,2,3).find(row=>row.id==='sixkw_battery_cable')?.qty).toBe('12')});
});

it('sets DC MCCB count to the battery count even if the previous quantity was different',()=>{
 const altered=base.map(row=>row.id==='sixkw_battery_protection'?{...row,qty:'7'}:row);
 expect(updateBatteryMaterials(altered,base,1,2).find(row=>row.id==='sixkw_battery_protection')?.qty).toBe('2');
});
