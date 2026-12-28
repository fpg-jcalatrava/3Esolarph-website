import {describe,expect,it} from 'vitest';
import {commercialDefaults} from '../../src/lib/commercial-input';
import {validateWholeCommercialAdjustments,validateWholeMaterialAdjustments} from '../../src/lib/whole-adjustments';
describe('project costing adjustments',()=>{
 it('accepts whole commercial values and rejects fractional adjustments',()=>{expect(()=>validateWholeCommercialAdjustments({...commercialDefaults,markupValue:'20.00'})).not.toThrow();expect(()=>validateWholeCommercialAdjustments({...commercialDefaults,markupValue:'20.5'})).toThrow('whole numbers');});
 it('requires whole material quantities without changing stored unit prices',()=>{expect(()=>validateWholeMaterialAdjustments([{id:'wire',qty:'2',price:'145.50'}])).not.toThrow();expect(()=>validateWholeMaterialAdjustments([{id:'wire',qty:'2.5',price:'145'}])).toThrow('whole numbers');});
});
