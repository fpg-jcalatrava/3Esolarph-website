import {describe,it,expect} from 'vitest';
import {resolveBattery} from '../../src/lib/battery-selection';
import {calculateProject} from '../../src/lib/costing';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {masterId} from '../../src/lib/itemized-master';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
const battery={id:'battery_choice',name:'Dyness Example',category:'Batteries',unit:'pc',brand:'Dyness'};
const catalog={...master,components:[...master.components,battery],prices:[...master.prices,...sixKwReference.map(x=>({id:masterId(x.id),price:Number(x.price),status:'Estimated',source:'Fixture',supplier:'Test'})),{id:battery.id,price:112000,status:'Estimated',source:'Fixture',supplier:'Test'}]};
describe('Solis battery selection',()=>{
 it('requires a real battery when one is requested',()=>{expect(()=>resolveBattery(catalog,'inv10',undefined,1)).toThrow('Select a battery');expect(()=>resolveBattery(catalog,'inv10','inv6',1)).toThrow('valid battery');expect(resolveBattery(catalog,'inv10',battery.id,1)).toBe(battery.id)});
 it('accepts a same-brand preset and rejects a mismatched preset for Deye',()=>{const deye={id:'deye_choice',name:'Deye battery',category:'Batteries',unit:'pc',brand:'Deye'};const extended={...catalog,components:[...catalog.components,deye]};expect(resolveBattery(extended,'inv6',deye.id,1)).toBe(deye.id);expect(()=>resolveBattery(extended,'inv6',battery.id,1)).toThrow('matching');});
 it('uses the selected battery price and name in 6 kW costing',()=>{const result=calculateProject(catalog,{groups:[{componentId:'inv10',quantity:1,batteries:1}],panelId:'panel',panels:10,rows:[5,5],strings:2,batteryId:battery.id});const line=result.lines.find(l=>l.id==='sixkw_battery');expect(line?.name).toBe('Dyness Example');expect(line?.subtotal).toBe(11200000n)});
});
