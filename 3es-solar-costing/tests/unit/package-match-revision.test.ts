import {beforeEach,describe,it,expect,vi} from 'vitest';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {masterId} from '../../src/lib/itemized-master';
import {agentMaterialRows} from '../../src/lib/agent-calculation';
import {commercialDefaults} from '../../src/lib/commercial-input';
const mocks=vi.hoisted(()=>({auth:vi.fn(),getCatalog:vi.fn(),templates:vi.fn(),layout:vi.fn(),commercial:vi.fn(),transaction:vi.fn(),create:vi.fn(),project:vi.fn(),update:vi.fn(),audit:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/server/auth',()=>({authenticated:mocks.auth,currentUser:vi.fn(),openPlanner:vi.fn(),plannerProtectedFields:[]}));
vi.mock('../../src/server/catalog',()=>({getCatalog:mocks.getCatalog,jsonSafe:(value:unknown)=>JSON.parse(JSON.stringify(value,(_k,v)=>typeof v==='bigint'?v.toString():v))}));
vi.mock('../../src/server/db',()=>({db:{packageTemplate:{findMany:mocks.templates,findUnique:mocks.layout},$transaction:mocks.transaction}}));
vi.mock('../../src/server/commercial-defaults',()=>({getCommercialDefaults:mocks.commercial}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error(`REDIRECT ${url}`)}}));
import {addRevision} from '../../src/app/projects/actions';
const standard:Record<string,{masterId:string;qty:string}>=Object.fromEntries(sixKwReference.map(x=>[x.id,{masterId:masterId(x.id),qty:x.qty}]));
standard.sixkw_panel.qty='18';standard.sixkw_battery={masterId:'battery_deye_se_f16',qty:'1'};
const plus={...structuredClone(standard),sixkw_panel:{masterId:'panel',qty:'24'},sixkw_battery:{masterId:'battery_deye_se_f16',qty:'2'},sixkw_labor:{masterId:'labor',qty:'2'}};
const catalog={...master,components:[...master.components,{id:'deye_ref_10kw',name:'Deye 10',category:'Inverters',unit:'pc',kw:10,type:'Hybrid',brand:'Deye'},{id:'battery_deye_se_f16',name:'Deye Battery',category:'Batteries',unit:'pc',brand:'Deye'}],prices:[...master.prices,...sixKwReference.map(x=>({id:masterId(x.id),price:Number(x.price),status:'Estimated'})),{id:'battery_deye_se_f16',price:118000,status:'Estimated'},{id:'deye_ref_10kw',price:79000,status:'Estimated'}],packageDefaults:{'10':standard,'10plus':plus},itemizedDefaults:standard};
const input={packageKey:'10',inverter:'deye_ref_10kw',batteryId:'battery_deye_se_f16',panels:24,batteries:2,rows:3,strings:3};const settings={...commercialDefaults,markupValue:'19',minimumTotal:'480000'},plusSettings={...commercialDefaults,markupValue:'15',minimumTotal:'660000'};
function form(custom=false){const f=new FormData(),rows=agentMaterialRows(catalog,{...input,defaultStrings:3}).map(row=>custom&&row.id==='sixkw_labor'?{...row,qty:'3'}:row);for(const [k,v] of Object.entries({...input,...settings,projectId:'project',baseRevision:'1',itemized:JSON.stringify(rows)}))f.set(k,String(v));return f;}
beforeEach(()=>{vi.clearAllMocks();mocks.auth.mockResolvedValue(true);mocks.getCatalog.mockResolvedValue(catalog);mocks.templates.mockResolvedValue([{id:'layout_10kw',data:{rows:3,strings:3}},{id:'layout_10pluskw',data:{rows:3,strings:3}},{id:'inverter_10pluskw',data:{inverter:'deye_ref_10kw'}}]);mocks.layout.mockResolvedValue({data:{strings:3}});mocks.commercial.mockImplementation(async(id:number)=>({settings:id===1010?plusSettings:settings}));mocks.project.mockResolvedValue({status:'DRAFT',revisions:[{number:1}]});mocks.transaction.mockImplementation(async(fn)=>fn({project:{findUniqueOrThrow:mocks.project,update:mocks.update},costingRevision:{create:mocks.create},auditLog:{create:mocks.audit}}));});
describe('revision package matching',()=>{
 it('saves the matching package defaults in the new revision',async()=>{await expect(addRevision(form())).rejects.toThrow('matched=10plus');const s=mocks.create.mock.calls[0][0].data.snapshot;expect(s.input.packageKey).toBe('10plus');expect(s.commercialSettings.markupValue).toBe('15');expect(s.input.itemized.find((r:{id:string})=>r.id==='sixkw_labor').qty).toBe('2');});
 it('retains customized material quantities in the new revision',async()=>{await expect(addRevision(form(true))).rejects.toThrow('matchCandidate=10plus');const s=mocks.create.mock.calls[0][0].data.snapshot;expect(s.input.packageKey).toBe('10');expect(s.input.itemized.find((r:{id:string})=>r.id==='sixkw_labor').qty).toBe('3');});
});
