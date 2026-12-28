import { describe, expect, it } from 'vitest';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
import { calculateProject } from '../../src/lib/costing';
const input = { costModel:'v2.1.7' as const, groups:[{componentId:'inv6',quantity:1,batteries:1}],panelId:'panel',panels:12,rows:[6,6],strings:2 };
describe('project BOM from v2.1.7 catalog',()=>{
  it('allocates tiered materials, battery and mounting',()=>{
    const result=calculateProject(master,input);
    expect(result.lines.find(x=>x.key==='battery:0')?.unitCentavos).toBe(11800000n);
    expect(result.lines.find(x=>x.id==='other_acc')?.subtotal).toBe(300000n);
    expect(result.lines.find(x=>x.id==='r24')?.quantity).toBe(12);
    expect(result.lines.find(x=>x.id==='r48')?.quantity).toBe(0);
    expect(result.confirmable).toBe(false); // approval workflow is not implemented yet
  });
  it('allocates GoodWe and Deye batteries separately',()=>{
    const r=calculateProject(master,{...input,groups:[{componentId:'inv16',quantity:1,batteries:1},{componentId:'inv6',quantity:1,batteries:1}]});
    expect(r.lines.find(x=>x.key==='battery:0')?.unitCentavos).toBe(12000000n);
    expect(r.lines.find(x=>x.key==='battery:1')?.unitCentavos).toBe(11800000n);
    expect(r.lines.find(x=>x.id==='other_acc')?.subtotal).toBe(600000n);
  });
  it('blocks pending prices and hybrid strings',()=>{
    const r=calculateProject(master,{...input,strings:null,overrides:{meter:{quantity:1}}});
    expect(r.confirmable).toBe(false); expect(r.missing.map(x=>x.id)).toContain('meter');
  });
  it('applies quantity and unit cost overrides',()=>{
    const r=calculateProject(master,{...input,overrides:{other_acc:{quantity:2,unitCentavos:100000n}}});
    expect(r.lines.find(x=>x.id==='other_acc')?.subtotal).toBe(200000n);
  });
  it('rejects grid tied battery and mismatched rows',()=>{
    expect(()=>calculateProject(master,{...input,groups:[{componentId:'inv0',quantity:1,batteries:1}]})).toThrow();
    expect(()=>calculateProject(master,{...input,rows:[5,6]})).toThrow();
  });
  it('uses configured limits and flags provisional estimates',()=>{const updated={...master,components:master.components.map(c=>c.id==='inv6'?{...c,pvStringLimit:{max:3,status:'provisional' as const,source:''}}:c)};const result=calculateProject(updated,{...input,strings:3});expect(result.warnings.join(' ')).toContain('provisional');expect(()=>calculateProject(updated,{...input,strings:4})).toThrow('at most 3');});
});
