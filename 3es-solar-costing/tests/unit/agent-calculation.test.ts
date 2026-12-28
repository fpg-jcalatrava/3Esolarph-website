import {describe,it,expect} from 'vitest';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {masterId} from '../../src/lib/itemized-master';
import {agentMaterialRows} from '../../src/lib/agent-calculation';
const defaults=Object.fromEntries(sixKwReference.map(item=>[item.id,{masterId:masterId(item.id),qty:item.qty}]));
const catalog={...master,itemizedDefaults:defaults,packageDefaults:{'6':defaults},prices:[...master.prices,...sixKwReference.map(item=>({id:masterId(item.id),price:Number(item.price),status:'Estimated'}))]};
const input={packageKey:'6',inverter:'inv6',panels:10,rows:2,strings:2,batteries:1,defaultStrings:2};
describe('agent calculator materials',()=>{
 it('derives materials from maintained defaults and ignores extra submitted fields',()=>{const rows=agentMaterialRows(catalog,{...input,qty_sixkw_labor:'0'} as typeof input);expect(rows.find(x=>x.id==='sixkw_labor')?.qty).toBe(defaults.sixkw_labor.qty);expect(rows.find(x=>x.id==='sixkw_rail')?.qty).toBe('12');});
 it('scales battery materials based on battery count',()=>{const rows=agentMaterialRows(catalog,{...input,batteries:2});expect(rows.find(x=>x.id==='sixkw_battery_cable')?.qty).toBe('6');expect(rows.find(x=>x.id==='sixkw_battery_protection')?.qty).toBe('2');});
 it('rejects incompatible package, invalid layout and excessive strings',()=>{expect(()=>agentMaterialRows(catalog,{...input,packageKey:'12'})).toThrow();expect(()=>agentMaterialRows(catalog,{...input,rows:11})).toThrow();expect(()=>agentMaterialRows(catalog,{...input,strings:3})).toThrow();});
 it('uses a saved custom string limit to derive related materials',()=>{const configured={...catalog,components:catalog.components.map(c=>c.id==='inv6'?{...c,pvStringLimit:{max:3,status:'provisional' as const,source:''}}:c)};const rows=agentMaterialRows(configured,{...input,strings:3});expect(rows.find(x=>x.id==='sixkw_dc_breaker')?.qty).toBe('3');expect(rows.find(x=>x.id==='sixkw_dc_spd')?.qty).toBe('3');expect(()=>agentMaterialRows(configured,{...input,strings:4})).toThrow('at most 3');});
});
