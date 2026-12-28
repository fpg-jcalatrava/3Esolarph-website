import {describe,it,expect} from 'vitest';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {mountingSuggestions,updateMountingRows} from '../../src/lib/mounting-quantities';
const base=sixKwReference.map(x=>({id:x.id,qty:x.qty,price:x.price}));
describe('itemized mounting quantities',()=>{
 it('preserves the reviewed ten-panel baseline',()=>expect(mountingSuggestions(base,10,2)).toMatchObject({sixkw_rail:'12',sixkw_splice:'8',sixkw_foot:'32',sixkw_mid:'16',sixkw_end:'8'}));
 it('adds mounting quantities for fourteen panels in two rows',()=>expect(mountingSuggestions(base,14,2)).toMatchObject({sixkw_rail:'16',sixkw_splice:'12',sixkw_foot:'32',sixkw_mid:'24',sixkw_end:'8'}));
 it('preserves project-specific manual quantities',()=>{const current=base.map(r=>r.id==='sixkw_rail'?{...r,qty:'20'}:r);const changed=updateMountingRows(current,base,{panels:10,rows:2},{panels:14,rows:2});expect(changed.find(r=>r.id==='sixkw_rail')?.qty).toBe('20');expect(changed.find(r=>r.id==='sixkw_mid')?.qty).toBe('24')});
 it('rejects incomplete layouts',()=>expect(mountingSuggestions(base,1,2)).toBeNull());
});
