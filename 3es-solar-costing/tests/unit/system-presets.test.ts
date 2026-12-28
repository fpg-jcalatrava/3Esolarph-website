import {describe,it,expect} from 'vitest';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
import {hasSystemDefaults,readPresets,valuesForInverter,applyItemizedEquipmentDefaults,applyEightKwDefaults,applyTenKwDefaults,applyPackageLayouts} from '../../src/lib/system-presets';
const presets=readPresets(master.templates.map(data=>({id:data.id,data})));
describe('inverter system presets',()=>{
 it('uses v2.1.7 quantities for 6, 8, 12 and 16 kW Deye',()=>{
  expect(valuesForInverter('inv6',presets)).toEqual({inverter:'inv6',panels:'10',rows:'2',strings:'',batteries:'1'});
  expect(valuesForInverter('inv7',presets)).toEqual({inverter:'inv7',panels:'14',rows:'2',strings:'',batteries:'1'});
  expect(valuesForInverter('inv9',presets)).toEqual({inverter:'inv9',panels:'24',rows:'4',strings:'',batteries:'2'});
  expect(valuesForInverter('inv5',presets)).toEqual({inverter:'inv5',panels:'36',rows:'3',strings:'',batteries:'1'});
 });
 it('defaults the Deye 6 kW inverter to two strings even when its stored preset differs',()=>expect(valuesForInverter('inv6',applyItemizedEquipmentDefaults([{id:'inv6',panels:10,rows:2,strings:1,batteries:1}])).strings).toBe('2'));
 it('uses the itemized panel and battery quantities for the 6 kW preset',()=>{const result=valuesForInverter('inv6',applyItemizedEquipmentDefaults(presets,{sixkw_panel:{qty:'12'},sixkw_battery:{qty:'2'}}));expect(result.panels).toBe('12');expect(result.batteries).toBe('2')});
 it('sets grid-tied templates without batteries',()=>expect(valuesForInverter('inv0',presets)).toEqual({inverter:'inv0',panels:'4',rows:'1',strings:'1',batteries:'0'}));
 it('does not invent quantities for missing or invalid presets',()=>{expect(valuesForInverter('unknown',presets)).toEqual({inverter:'unknown',panels:'',rows:'',strings:'',batteries:''});expect(readPresets([{id:'x',data:{id:'x',panels:2,rows:3,strings:null,batteries:1}}])).toEqual([])});
});

it('uses the original 8 kW template for current models and applies maintained quantities',()=>{const components=[{id:'deye_ref_8kw',category:'Inverters',kw:8,type:'Hybrid'}];const result=applyEightKwDefaults(presets,components,{sixkw_panel:{qty:'16'},sixkw_battery:{qty:'2'}});expect(valuesForInverter('deye_ref_8kw',result)).toEqual({inverter:'deye_ref_8kw',panels:'16',rows:'2',strings:'',batteries:'2'});expect(valuesForInverter('inv6',result)).toEqual(valuesForInverter('inv6',presets));});

it('applies the package layout but leaves incompatible string counts unselected',()=>{const inv=[{id:'inv6',kw:6},{id:'deye_ref_8kw',kw:8}];const base=applyEightKwDefaults(presets,[{id:'deye_ref_8kw',kw:8,category:'Inverters',type:'Hybrid'}]);const result=applyPackageLayouts(base,inv,{'6':{rows:3,strings:3},'8':{rows:4,strings:3}});expect(valuesForInverter('inv6',result)).toMatchObject({rows:'3',strings:''});expect(valuesForInverter('deye_ref_8kw',result)).toMatchObject({rows:'4',strings:'3'});});

it('applies maintained 10 kW quantities to current hybrid inverter models',()=>{const c=[{id:'deye_ref_10kw',category:'Inverters',kw:10,type:'Hybrid'}];const p=applyTenKwDefaults(presets,c,{sixkw_panel:{qty:'20'},sixkw_battery:{qty:'2'}});expect(valuesForInverter('deye_ref_10kw',p)).toEqual({inverter:'deye_ref_10kw',panels:'20',rows:'3',strings:'',batteries:'2'});});

it('recognizes configured package defaults when an inverter has no legacy preset',()=>{expect(hasSystemDefaults('deye_ref_12kw','12',[],{'12':{panels:24,batteries:1,rows:3,strings:3}})).toBe(true);expect(hasSystemDefaults('deye_ref_12kw','12',[],{})).toBe(false);expect(hasSystemDefaults('inv6','6',presets,{})).toBe(true)});
