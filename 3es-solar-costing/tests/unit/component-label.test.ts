import {describe,it,expect} from 'vitest';
import {componentLabel,componentRecordLabel} from '../../src/lib/component-label';
import {groupByBrand} from '../../src/lib/component-brands';
describe('equipment labels and brands',()=>{
 it('shows the recorded inverter capacity and model without duplicating the brand',()=>expect(componentLabel('Deye SUN-6K-SG06LP1-EU-CM2','Deye','Inverters',undefined,{kw:6})).toBe('Deye - 6 kW - SUN-6K-SG06LP1-EU-CM2'));
 it('preserves an unconfirmed model and does not repeat the capacity',()=>expect(componentLabel('Deye 10 kW (model pending)','Deye','Inverters',undefined,{kw:10})).toBe('Deye - 10 kW - (model pending)'));
 it('uses amp-hours for batteries and preserves the recorded voltage',()=>expect(componentLabel('Deye SE-F16 — 51.2 V, 314 Ah','Deye','Batteries',undefined,{ah:314})).toBe('Deye - 314 Ah - SE-F16 — 51.2 V'));
 it('does not invent missing specifications',()=>expect(componentLabel('CST — 200 Ah (model unconfirmed)','CST','Batteries')).toBe('CST - 200 Ah (model unconfirmed)'));
 it('uses recorded metadata for capacity and model',()=>expect(componentRecordLabel({name:'Battery',brand:'Brand',category:'Batteries',details:{ah:100,model:'M1'}})).toBe('Brand - 100 Ah - Battery — M1'));
 it('groups brands case-insensitively and puts unspecified brands last',()=>expect(groupByBrand([{brand:'Solis',name:'S1'},{brand:'deye',name:'D2'},{brand:'Deye',name:'D1'},{name:'Unknown'}]).map(g=>[g.label,g.items.length])).toEqual([['deye',2],['Solis',1],['Unspecified Brand',1]]));
});
