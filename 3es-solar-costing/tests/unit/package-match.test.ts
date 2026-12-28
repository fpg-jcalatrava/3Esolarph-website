import {describe,it,expect} from 'vitest';
import {exactPackageMatch} from '../../src/lib/package-match';
import type {Catalog} from '../../src/lib/costing';
const catalog:Catalog={components:[{id:'deye_ref_10kw',name:'Deye 10 kW',category:'Inverters',unit:'unit',brand:'Deye',kw:10,type:'Hybrid'},{id:'goodwe10',name:'GoodWe 10 kW',category:'Inverters',unit:'unit',brand:'GoodWe',kw:10,type:'Hybrid'}],prices:[],packageDefaults:{'10':{sixkw_panel:{masterId:'panel',qty:'18'},sixkw_battery:{masterId:'battery_deye_se_f16',qty:'1'}},'10plus':{sixkw_panel:{masterId:'panel',qty:'24'},sixkw_battery:{masterId:'battery_deye_se_f16',qty:'2'}}}};
const templates=[{id:'layout_10kw',data:{rows:3,strings:3}},{id:'layout_10pluskw',data:{rows:3,strings:3}},{id:'inverter_10pluskw',data:{inverter:'deye_ref_10kw'}}];
const input={packageKey:'10',inverter:'deye_ref_10kw',batteryId:'battery_deye_se_f16',panels:24,batteries:2,rows:3,strings:3};
describe('exact configured package matching',()=>{
 it('matches the 10 kW+ configuration and works in the reverse direction',()=>{expect(exactPackageMatch(catalog,templates,input)).toBe('10plus');expect(exactPackageMatch(catalog,templates,{...input,packageKey:'10plus',panels:18,batteries:1})).toBe('10');});
 it('does not match a different inverter, battery, panel reference or layout',()=>{expect(exactPackageMatch(catalog,templates,{...input,inverter:'goodwe10'})).toBeUndefined();expect(exactPackageMatch(catalog,templates,{...input,batteryId:'other'})).toBeUndefined();expect(exactPackageMatch(catalog,templates,{...input,rows:2})).toBeUndefined();expect(exactPackageMatch(catalog,templates,{...input,strings:2})).toBeUndefined();expect(exactPackageMatch({...catalog,packageDefaults:{...catalog.packageDefaults,'10plus':{...catalog.packageDefaults!['10plus'],sixkw_panel:{masterId:'other-panel',qty:'24'}}}},templates,input)).toBeUndefined();});
 it('does not switch when the selected package already matches or a target is incomplete',()=>{expect(exactPackageMatch(catalog,templates,{...input,packageKey:'10plus'})).toBeUndefined();expect(exactPackageMatch(catalog,templates.filter(t=>t.id!=='layout_10pluskw'),input)).toBeUndefined();});
});
