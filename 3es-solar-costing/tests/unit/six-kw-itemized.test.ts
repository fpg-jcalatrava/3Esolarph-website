import {describe,it,expect} from 'vitest';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
import {calculateProject} from '../../src/lib/costing';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {sixKwStartingRows,catalogForInverter} from '../../src/lib/six-kw-itemized';
import {masterId} from '../../src/lib/itemized-master';
const catalog={...master,prices:[...master.prices,...sixKwReference.map(x=>({id:masterId(x.id),price:Number(x.price),status:'Estimated',source:'User worksheet',supplier:'Unspecified'}))]};
const input={groups:[{componentId:'inv6',quantity:1,batteries:1}],panelId:'panel',panels:10,rows:[5,5],strings:2,commercial:{contingencyBps:0n,extra:0n,markup:{kind:'percentage' as const,bps:2000n},discount:0n,vatBps:0n,roundTo:500000n}};
describe('user-provided 6 kW itemized reference',()=>{
 it('calculates ₱282,210 without duplicated legacy allowances',()=>{const r=calculateProject(catalog,input);expect(r.financials.direct).toBe(28221000n);expect(r.financials.total).toBe(34000000n);expect(r.lines.some(l=>l.id==='pvwire'||l.id==='other_acc')).toBe(false)});
 it('uses selected panel and battery quantities without a fixed reference warning',()=>{const r=calculateProject(catalog,{...input,panels:12,rows:[6,6]});expect(r.financials.direct).toBe(29381000n);expect(r.warnings.some(w=>w.includes('10-panel'))).toBe(false)});
 it('uses editable prices and marks missing prices',()=>{const rows=sixKwStartingRows(catalog).map(r=>r.id==='sixkw_pvcable'?{...r,price:''}:r);const r=calculateProject(catalog,{...input,itemized:rows});expect(r.missing.map(l=>l.id)).toContain('sixkw_pvcable');expect(r.financials.direct).toBe(27496000n)});
 it('uses current master prices for mapped materials',()=>{const rows=sixKwStartingRows({...catalog,prices:[...catalog.prices,{id:'panel',price:6000,status:'Estimated',source:'Updated',supplier:'Unspecified'}]});expect(rows.find(r=>r.id==='sixkw_panel')?.price).toBe('6000')});
 it('applies maintained component links and default quantities to new estimates',()=>{const configured={...catalog,itemizedDefaults:{sixkw_foot:{masterId:'mid',qty:'11'}}};const rows=sixKwStartingRows(configured);expect(rows.find(r=>r.id==='sixkw_foot')).toMatchObject({qty:'11',price:'45'});});
 it('uses 6 kW shared materials with GoodWe equipment and its battery price',()=>{const result=calculateProject(catalog,{...input,groups:[{componentId:'inv16',quantity:1,batteries:1}]});expect(result.lines.find(l=>l.id==='sixkw_inverter')?.name).toBe('GW6000-ES-C10');expect(result.lines.find(l=>l.id==='sixkw_battery')?.unitCentavos).toBe(12000000n);expect(result.lines.find(l=>l.id==='sixkw_rail')?.unitCentavos).toBe(55000n)});
 it('keeps unpriced Sungrow inverter and battery pending',()=>{const testCatalog={...catalog,components:[...catalog.components,{id:'sungrow_mg6rl',name:'Sungrow MG6RL',category:'Inverters',unit:'pc',kw:6,type:'Hybrid',brand:'Sungrow'}],prices:[...catalog.prices,{id:'sungrow_mg6rl',price:null,status:'Pending',source:'',supplier:''},{id:'battery_sungrow_pending',price:null,status:'Pending',source:'',supplier:''}]};const result=calculateProject(testCatalog,{...input,groups:[{componentId:'sungrow_mg6rl',quantity:1,batteries:1}]});expect(result.missing.map(x=>x.id)).toEqual(expect.arrayContaining(['sixkw_inverter','sixkw_battery']))});
 it('rejects altered item IDs and invalid values',()=>{const rows=sixKwStartingRows(catalog);expect(()=>calculateProject(catalog,{...input,itemized:rows.map((r,i)=>i? r:{...r,id:'unknown'})})).toThrow();expect(()=>calculateProject(catalog,{...input,panels:-1})).toThrow()});
});

it('keeps 8 kW package defaults separate and uses them for itemized costing',()=>{const c={...catalog,components:[...catalog.components,{id:'deye_ref_8kw',name:'Deye 8 kW',category:'Inverters',unit:'pc',kw:8,type:'Hybrid',brand:'Deye'}],itemizedDefaults:{sixkw_foot:{masterId:'mid',qty:'11'}},itemizedDefaults8:{sixkw_foot:{masterId:'mid',qty:'22'}}};const selected=catalogForInverter(c,'deye_ref_8kw');expect(sixKwStartingRows(selected,'deye_ref_8kw').find(r=>r.id==='sixkw_panel')?.qty).toBe('14');expect(sixKwStartingRows(selected,'deye_ref_8kw').find(r=>r.id==='sixkw_foot')?.qty).toBe('22');expect(sixKwStartingRows(c,'inv6').find(r=>r.id==='sixkw_foot')?.qty).toBe('11');const result=calculateProject(c,{...input,groups:[{componentId:'deye_ref_8kw',quantity:1,batteries:1}],panels:14,rows:[7,7]});expect(result.lines.find(l=>l.id==='sixkw_foot')?.quantity).toBe(22);expect(result.warnings.some(w=>w.includes('10-panel'))).toBe(false)});

it('uses independent 10 kW defaults and itemized costs for new estimates',()=>{
 const c={...catalog,components:[...catalog.components,{id:'deye_ref_10kw',name:'Deye 10 kW',category:'Inverters',unit:'pc',kw:10,type:'Hybrid',brand:'Deye'}],itemizedDefaults:{sixkw_foot:{masterId:'mid',qty:'11'}},itemizedDefaults8:{sixkw_foot:{masterId:'mid',qty:'22'}},itemizedDefaults10:{sixkw_foot:{masterId:'mid',qty:'33'}}};
 const selected=catalogForInverter(c,'deye_ref_10kw');
 expect(sixKwStartingRows(selected,'deye_ref_10kw').find(r=>r.id==='sixkw_panel')?.qty).toBe('18');
 expect(sixKwStartingRows(selected,'deye_ref_10kw').find(r=>r.id==='sixkw_foot')?.qty).toBe('33');
 const result=calculateProject(c,{...input,groups:[{componentId:'deye_ref_10kw',quantity:1,batteries:1}],panels:18,rows:[6,6,6]});
 expect(result.lines.find(l=>l.id==='sixkw_foot')?.quantity).toBe(33);
 expect(sixKwStartingRows(catalogForInverter(c,'inv6'),'inv6').find(r=>r.id==='sixkw_foot')?.qty).toBe('11');
});

it('preserves older saved rows when separate electrical lines are introduced',()=>{
 const added=new Set(['sixkw_pv_positive','sixkw_pv_negative','sixkw_ac_line','sixkw_ac_neutral','sixkw_ac_mccb']);
 const old=sixKwStartingRows(catalog).filter(row=>!added.has(row.id));
 const result=calculateProject(catalog,{...input,itemized:old});
 expect(result.financials.direct).toBe(28221000n);
 for(const id of added)expect(result.lines.find(line=>line.id===id)?.quantity).toBe(0);
});

it('adds battery connection allowances when calculating two batteries without overrides',()=>{
 const result=calculateProject(catalog,{...input,groups:[{componentId:'inv6',quantity:1,batteries:2}]});
 expect(result.lines.find(line=>line.id==='sixkw_battery_cable')?.quantity).toBe(6);
 expect(result.lines.find(line=>line.id==='sixkw_battery_protection')?.quantity).toBe(2);
});

it('uses exactly one battery protection device per battery even with stale material quantities',()=>{
 const rows=sixKwStartingRows(catalog).map(row=>row.id==='sixkw_battery_protection'?{...row,qty:'9'}:row);
 for(const batteries of [0,1,3]){
  const result=calculateProject(catalog,{...input,groups:[{componentId:'inv6',quantity:1,batteries}],itemized:rows});
  expect(result.lines.find(line=>line.id==='sixkw_battery_protection')?.quantity).toBe(batteries);
 }
});
