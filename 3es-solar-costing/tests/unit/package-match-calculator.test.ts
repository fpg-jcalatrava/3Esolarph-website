import {beforeEach,describe,it,expect,vi} from 'vitest';
import master from '../../references/v2.1.7/3ES_Master_Data.json';
import {sixKwReference} from '../../src/lib/six-kw-reference';
import {masterId} from '../../src/lib/itemized-master';
import {agentMaterialRows} from '../../src/lib/agent-calculation';
import {commercialDefaults} from '../../src/lib/commercial-input';
const mocks=vi.hoisted(()=>({auth:vi.fn(),getCatalog:vi.fn(),templates:vi.fn(),layout:vi.fn(),commercial:vi.fn(),preview:vi.fn(),remove:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/server/auth',()=>({authenticated:mocks.auth}));
vi.mock('../../src/server/catalog',()=>({getCatalog:mocks.getCatalog}));
vi.mock('../../src/server/db',()=>({db:{packageTemplate:{findMany:mocks.templates,findUnique:mocks.layout},calculationPreview:{create:mocks.preview,deleteMany:mocks.remove}}}));
vi.mock('../../src/server/commercial-defaults',()=>({getCommercialDefaults:mocks.commercial}));
import {POST} from '../../src/app/api/calculate/route';
const standard:Record<string,{masterId:string;qty:string}>=Object.fromEntries(sixKwReference.map(x=>[x.id,{masterId:masterId(x.id),qty:x.qty}]));
standard.sixkw_panel.qty='18';standard.sixkw_battery={masterId:'battery_deye_se_f16',qty:'1'};
const plus={...structuredClone(standard),sixkw_panel:{masterId:'panel',qty:'24'},sixkw_battery:{masterId:'battery_deye_se_f16',qty:'2'},sixkw_labor:{masterId:'labor',qty:'2'}};
const catalog={...master,components:[...master.components,{id:'deye_ref_10kw',name:'Deye 10',category:'Inverters',unit:'pc',kw:10,type:'Hybrid',brand:'Deye'},{id:'battery_deye_se_f16',name:'Deye Battery',category:'Batteries',unit:'pc',brand:'Deye'}],prices:[...master.prices,...sixKwReference.map(x=>({id:masterId(x.id),price:Number(x.price),status:'Estimated'})),{id:'battery_deye_se_f16',price:118000,status:'Estimated'},{id:'deye_ref_10kw',price:79000,status:'Estimated'}],packageDefaults:{'10':standard,'10plus':plus},itemizedDefaults:standard};
const templates=[{id:'layout_10kw',data:{rows:3,strings:3}},{id:'layout_10pluskw',data:{rows:3,strings:3}},{id:'inverter_10pluskw',data:{inverter:'deye_ref_10kw'}}];
const input={packageKey:'10',inverter:'deye_ref_10kw',batteryId:'battery_deye_se_f16',panels:24,batteries:2,rows:3,strings:3};
const settings={...commercialDefaults,markupValue:'19',minimumTotal:'480000'},plusSettings={...commercialDefaults,markupValue:'15',minimumTotal:'660000'};
function request(options:{customLabor?:boolean;customCommercial?:boolean}={}){const material=agentMaterialRows(catalog,{...input,defaultStrings:3}).map(row=>options.customLabor&&row.id==='sixkw_labor'?{...row,qty:'3'}:row);const f=new FormData();for(const [k,v] of Object.entries({...input,...settings,...(options.customCommercial?{extra:'1000'}:{}),itemized:JSON.stringify(material)}))f.set(k,String(v));return new Request('http://localhost/api/calculate',{method:'POST',headers:{origin:'http://localhost',host:'localhost'},body:f});}
beforeEach(()=>{vi.clearAllMocks();mocks.auth.mockResolvedValue(true);mocks.getCatalog.mockResolvedValue(catalog);mocks.templates.mockResolvedValue(templates);mocks.layout.mockResolvedValue({data:{strings:3}});mocks.commercial.mockImplementation(async(id:number)=>({settings:id===1010?plusSettings:settings}));mocks.preview.mockResolvedValue({id:'preview'});});
describe('calculator package matching',()=>{
 it('applies 10 kW+ materials and commercial settings to the matching estimate',async()=>{const res=await POST(request());expect(res.status).toBe(303);const p=mocks.preview.mock.calls[0][0].data.payload;expect(p).toMatchObject({packageKey:'10plus',matchedFrom:'10',markupValue:'15',minimumTotal:'660000'});expect(JSON.parse(p.itemized).find((row:{id:string})=>row.id==='sixkw_labor').qty).toBe('2');});
 it('keeps manual material or commercial changes and flags the matching package',async()=>{for(const options of [{customLabor:true},{customCommercial:true}]){mocks.preview.mockClear();const res=await POST(request(options));expect(res.status).toBe(303);expect(mocks.preview.mock.calls[0][0].data.payload).toMatchObject({packageKey:'10',matchCandidate:'10plus',markupValue:'19'});}});
});
