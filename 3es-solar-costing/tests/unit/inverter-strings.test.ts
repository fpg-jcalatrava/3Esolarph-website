import {describe,it,expect} from 'vitest';
import {inverterStringLimit,validateInverterStrings} from '../../src/lib/inverter-strings';
describe('inverter PV string limits',()=>{
 it('rejects three strings on the 6 kW Deye',()=>{expect(()=>validateInverterStrings('inv6',3)).toThrow('at most 2');expect(()=>validateInverterStrings('inv6',2)).not.toThrow()});
 it('uses the individual GoodWe, Deye and Sungrow limits',()=>{expect(inverterStringLimit('inv17')?.max).toBe(3);expect(inverterStringLimit('deye_ref_12kw')?.max).toBe(5);expect(inverterStringLimit('deye_ref_16kw')?.max).toBe(6);expect(inverterStringLimit('sungrow_mg6rl')?.max).toBe(2)});
 it('requires a verified limit before accepting a string count',()=>{expect(inverterStringLimit('unknown')).toBeUndefined();expect(()=>validateInverterStrings('unknown',1)).toThrow('not been verified')});
});

describe('maintained inverter string configuration',()=>{
 it('uses a provisional configured limit and rejects values beyond it',()=>{const inverter={pvStringLimit:{max:3,status:'provisional' as const,source:''}};expect(inverterStringLimit('custom',inverter)).toMatchObject({max:3,status:'provisional'});expect(()=>validateInverterStrings('custom',3,inverter)).not.toThrow();expect(()=>validateInverterStrings('custom',4,inverter)).toThrow('at most 3');});
 it('allows explicitly clearing an old preset instead of falling back to the hardcoded value',()=>{const inverter={pvStringLimit:{max:null,status:'provisional' as const,source:''}};expect(inverterStringLimit('inv6',inverter)).toBeUndefined();expect(()=>validateInverterStrings('inv6',1,inverter)).toThrow('not been verified');});
 it('retains a cited verified limit and downgrades a source-free one',()=>{expect(inverterStringLimit('custom',{pvStringLimit:{max:2,status:'verified',source:'manufacturer datasheet'}})?.status).toBe('verified');expect(inverterStringLimit('custom',{pvStringLimit:{max:2,status:'verified',source:''}})?.status).toBe('provisional');});
});
