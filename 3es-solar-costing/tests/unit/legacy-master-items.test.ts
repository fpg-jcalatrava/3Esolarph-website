import {describe,expect,it} from 'vitest';
import {isRetiredMasterItem} from '../../src/lib/legacy-master-items';
describe('retired master pricing entries',()=>{
 it('hides replaced generic and old allowance entries',()=>{for(const id of ['ac','acwire','bw','mccb','pvwire','enc','legacy_allowance_acwire'])expect(isRetiredMasterItem(id)).toBe(true)});
 it('keeps specific components and active protection entries available',()=>{for(const id of ['ac_mccb_63a','dc_mccb_160a','dc_wire_6_0_mm2','ac_wire_14_0_mm2','dc','aspd','dspd'])expect(isRetiredMasterItem(id)).toBe(false)});
});
