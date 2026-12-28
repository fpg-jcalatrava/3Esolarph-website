import {describe,it,expect} from 'vitest';
import {savedInverterModel} from '../../src/lib/review-prefill';
describe('saved inverter review prefill',()=>{
 it('uses the model from the saved revision',()=>expect(savedInverterModel([{id:'sixkw_inverter',name:'Deye - SUN-6K-SG06LP1-EU-CM2'}],'Deye')).toBe('SUN-6K-SG06LP1-EU-CM2'));
 it('leaves unconfirmed model names empty',()=>expect(savedInverterModel([{category:'Inverters',name:'Deye 6 kW (model pending)'}],'Deye')).toBe(''));
 it('supports saved model without a brand prefix',()=>expect(savedInverterModel([{key:'inverter:0',name:'GW6000-ES-C10'}],'GoodWe')).toBe('GW6000-ES-C10'));
 it('extracts the model from the current brand, capacity and model format',()=>{expect(savedInverterModel([{id:'sixkw_inverter',name:'Deye - 10 kW - SUN-10K-SG06LP1-EU-CM3'}],'Deye')).toBe('SUN-10K-SG06LP1-EU-CM3');expect(savedInverterModel([{category:'Inverters',name:'Solis - 10 kW - S6-EH1P10K-L-PLUS'}],'Solis')).toBe('S6-EH1P10K-L-PLUS');});
 it('does not invent a model from the capacity or pending model labels',()=>{expect(savedInverterModel([{id:'sixkw_inverter',name:'Deye - 10 kW'}],'Deye')).toBe('');expect(savedInverterModel([{id:'sixkw_inverter',name:'Deye - 10 kW - (model pending)'}],'Deye')).toBe('');});
});
