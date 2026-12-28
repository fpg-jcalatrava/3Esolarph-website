import {describe,expect,it} from 'vitest';
import {calculateProject,type Catalog} from '../../src/lib/costing';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {commercialTerms,commercialSchema} from '../../src/lib/commercial-input';
import {belowPackageMinimumConfiguration} from '../../src/lib/package-minimum';

const defaults={sixkw_panel:{masterId:'panel',qty:'24'},sixkw_battery:{masterId:'battery',qty:'2'}};
const catalog:Catalog={components:[{id:'deye_ref_10kw',name:'Deye 10 kW',category:'Inverters',unit:'unit',kw:10,type:'Hybrid',brand:'Deye'},{id:'battery',name:'Battery',category:'Batteries',unit:'unit'},{id:'panel',name:'Panel',category:'Solar_Panels',unit:'panel',watts:620,width:1134}],prices:[],packageDefaults:{'10plus':defaults}};
const rows=sixKwReference.map(spec=>({id:spec.id,qty:spec.id==='sixkw_battery'?'2':spec.id==='sixkw_panel'?'24':spec.qty,price:spec.id==='sixkw_inverter'?'50000':spec.id==='sixkw_battery'?'118000':spec.id==='sixkw_panel'?'5800':'0'}));
const terms=commercialTerms(commercialSchema.parse({markupMode:'percentage',markupValue:'15',contingency:'0',extra:'0',discount:'0',vat:'0',roundTo:'5000',minimumTotal:'660000'}));
function calculate(batteries:number,panels=24){return calculateProject(catalog,{packageKey:'10plus',batteryId:'battery',groups:[{componentId:'deye_ref_10kw',quantity:1,batteries}],panelId:'panel',panels,rows:[panels],strings:2,itemized:rows,commercial:terms});}
describe('package minimums for reduced configurations',()=>{
 it('retains the configured minimum for the standard package',()=>{const r=calculate(2);expect(r.financials.total).toBe(66000000n);expect(r.financials.minimumAdjustment).toBeGreaterThan(0n);});
 it('does not apply the two-battery minimum to a one-battery system',()=>{const r=calculate(1);expect(r.financials.total).toBe(35500000n);expect(r.financials.minimumAdjustment).toBe(0n);expect(r.warnings).toContain('The package minimum is not applied because this system has fewer panels or batteries than the configured package.');});
 it('does not apply the minimum when panels are reduced',()=>{expect(calculate(2,20).financials.minimumAdjustment).toBe(0n);});
 it('keeps the minimum for upgrades and does not infer a missing baseline',()=>{expect(belowPackageMinimumConfiguration(defaults,25,2)).toBe(false);expect(belowPackageMinimumConfiguration(undefined,1,0)).toBe(false);});
});
