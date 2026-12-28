import {describe,expect,it} from 'vitest';
import {hasUnconfirmedModel} from '../../src/lib/component-availability';
describe('calculator equipment model availability',()=>{
 it('hides models explicitly marked unconfirmed or pending',()=>{for(const name of ['Dyness — 100 Ah (model unconfirmed)','Deye 10 kW (model pending)','Example — pending model','Example model not confirmed'])expect(hasUnconfirmedModel({name})).toBe(true);});
 it('does not confuse missing prices or provisional string limits with an unconfirmed model',()=>{expect(hasUnconfirmedModel({name:'Sungrow - MBL160',model:'MBL160'})).toBe(false);expect(hasUnconfirmedModel({name:'GoodWe - 6 kW - GW6000'})).toBe(false);expect(hasUnconfirmedModel({name:'Deye — 314 Ah',model:'model unconfirmed'})).toBe(true);});
});
