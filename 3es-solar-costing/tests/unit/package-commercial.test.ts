import {beforeEach,describe,expect,it,vi} from 'vitest';
const {records,db,redirect}=vi.hoisted(()=>{
 const records=new Map<number,{version:number;settings:Record<string,string>}>();
 const table={findUnique:vi.fn(async({where}:{where:{id:number}})=>records.get(where.id)??null),create:vi.fn(async({data}:{data:{id:number;version:number;settings:Record<string,string>}})=>{records.set(data.id,{version:data.version,settings:data.settings})}),updateMany:vi.fn(async({where,data}:{where:{id:number;version:number};data:{settings:Record<string,string>}})=>{const old=records.get(where.id);if(!old||old.version!==where.version)return {count:0};records.set(where.id,{version:old.version+1,settings:data.settings});return {count:1}})};
 const tx={commercialDefaults:table,auditLog:{create:vi.fn(async()=>({}))}};
 return {records,db:{...tx,$transaction:async(fn:(t:typeof tx)=>Promise<void>)=>fn(tx)},redirect:vi.fn((path:string)=>{throw new Error(`redirect:${path}`)})};
});
vi.mock('server-only',()=>({}));
vi.mock('../../src/server/db',()=>({db}));
vi.mock('../../src/server/auth',()=>({authenticated:async()=>true}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('next/navigation',()=>({redirect}));
import {getCommercialDefaults} from '../../src/server/commercial-defaults';
import {updateCommercialDefaults} from '../../src/app/commercial/actions';
const values={markupMode:'percentage',markupValue:'25',contingency:'0',extra:'0',discount:'0',vat:'0',roundTo:'5000'};
beforeEach(()=>{records.clear();vi.clearAllMocks()});
describe('commercial defaults per package',()=>{
 it('inherits existing shared settings until that package is saved',async()=>{records.set(1,{version:4,settings:{...values,markupValue:'30'}});expect((await getCommercialDefaults(6)).settings.markupValue).toBe('30');expect((await getCommercialDefaults(8)).version).toBe(0)});
 it('saves one size without modifying other sizes or shared defaults',async()=>{records.set(1,{version:4,settings:values});records.set(6,{version:1,settings:{...values,markupValue:'20'}});const form=new FormData();for(const [k,v] of Object.entries({...values,size:'8',version:'0',markupValue:'35'}))form.set(k,v);await expect(updateCommercialDefaults(form)).rejects.toThrow('redirect:/itemized?size=8&saved=1');expect(records.get(8)?.settings.markupValue).toBe('35');expect(records.get(6)?.settings.markupValue).toBe('20');expect(records.get(1)?.settings.markupValue).toBe('25')});
 it('saves a package minimum independently and leaves legacy settings at zero',async()=>{records.set(6,{version:1,settings:values});const form=new FormData();for(const [k,v] of Object.entries({...values,size:'8',version:'0',minimumTotal:'350000'}))form.set(k,v);await expect(updateCommercialDefaults(form)).rejects.toThrow('redirect:');expect((await getCommercialDefaults(8)).settings.minimumTotal).toBe('350000');expect((await getCommercialDefaults(6)).settings.minimumTotal).toBe('0')});
 it('never inherits a package minimum from legacy shared settings',async()=>{records.set(1,{version:1,settings:{...values,minimumTotal:'350000'}});const settings=(await getCommercialDefaults(10)).settings;expect(settings.minimumTotal).toBe('0');expect(settings.markupValue).toBe('25')});
 it('keeps saved minimums independent when a different package changes',async()=>{records.set(6,{version:1,settings:{...values,minimumTotal:'350000'}});records.set(8,{version:1,settings:{...values,minimumTotal:'420000'}});const form=new FormData();for(const [k,v] of Object.entries({...values,size:'6',version:'1',minimumTotal:'360000'}))form.set(k,v);await expect(updateCommercialDefaults(form)).rejects.toThrow('redirect:');expect((await getCommercialDefaults(6)).settings.minimumTotal).toBe('360000');expect((await getCommercialDefaults(8)).settings.minimumTotal).toBe('420000')});
});
