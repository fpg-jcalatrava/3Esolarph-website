import {beforeEach,describe,expect,it,vi} from 'vitest';

const {templates,tx,revalidatePath,authenticated}=vi.hoisted(()=>{
 const templates=new Map<string,unknown>();
 const tx={component:{findUniqueOrThrow:vi.fn(async()=>({unit:'panel'}))},packageTemplate:{findUnique:vi.fn(async({where}:{where:{id:string}})=>templates.has(where.id)?{data:templates.get(where.id)}:null),upsert:vi.fn(async({where,create,update}:{where:{id:string};create:{data:unknown};update:{data:unknown}})=>{templates.set(where.id,templates.has(where.id)?update.data:create.data)})},auditLog:{create:vi.fn(async()=>({}))}};
 return {templates,tx,revalidatePath:vi.fn(),authenticated:vi.fn(async()=>true)};
});
vi.mock('../../src/server/db',()=>({db:{$transaction:async (run:(client:typeof tx)=>Promise<void>)=>run(tx)}}));
vi.mock('../../src/server/auth',()=>({authenticated}));
vi.mock('next/cache',()=>({revalidatePath}));
import {updateItemized,updatePackageLayout} from '../../src/app/itemized/actions';

beforeEach(()=>{templates.clear();vi.clearAllMocks()});
describe('package default persistence',()=>{
 it('saves the panel quantity separately for each package and keeps related values',async()=>{
  templates.set('itemized_8kw',{sixkw_battery:{masterId:'battery_deye_se_f16',qty:'2'}});
  const form=new FormData();for(const [key,value] of Object.entries({size:'8',id:'sixkw_panel',masterId:'panel',qty:'16'}))form.set(key,value);
  await updateItemized(form);
  const saved=templates.get('itemized_8kw') as Record<string,{qty:string}>;
  expect(saved.sixkw_panel.qty).toBe('16');expect(saved.sixkw_battery.qty).toBe('2');expect(templates.has('itemized_6kw')).toBe(false);expect(revalidatePath).toHaveBeenCalledWith('/');
 });
 it('saves panel layout per size and preserves previously saved defaults',async()=>{
  templates.set('itemized_8kw',{sixkw_panel:{masterId:'panel',qty:'16'}});
  const form=new FormData();for(const [key,value] of Object.entries({size:'8',rows:'2',strings:'3'}))form.set(key,value);
  await updatePackageLayout(form);
  expect(templates.get('layout_8kw')).toEqual({rows:2,strings:3});expect((templates.get('itemized_8kw') as Record<string,{qty:string}>).sixkw_panel.qty).toBe('16');
 });
});

it('stores 10 kW material quantities without changing 8 kW',async()=>{templates.set('itemized_8kw',{sixkw_panel:{masterId:'panel',qty:'14'}});const form=new FormData();for(const [k,v] of Object.entries({size:'10',id:'sixkw_panel',masterId:'panel',qty:'20'}))form.set(k,v);await updateItemized(form);expect((templates.get('itemized_10kw') as Record<string,{qty:string}>).sixkw_panel.qty).toBe('20');expect((templates.get('itemized_8kw') as Record<string,{qty:string}>).sixkw_panel.qty).toBe('14')});

it('updates per-string materials in the selected package without altering other package defaults',async()=>{
 templates.set('itemized_8kw',{sixkw_panel:{masterId:'panel',qty:'14'},sixkw_pvcable:{masterId:'pvwire',qty:'50'},sixkw_dc_breaker:{masterId:'dc',qty:'2'},sixkw_dc_spd:{masterId:'dspd',qty:'2'}});
 templates.set('itemized_6kw',{sixkw_pvcable:{masterId:'pvwire',qty:'50'}});
 const form=new FormData();for(const [k,v] of Object.entries({size:'8',rows:'2',strings:'3'}))form.set(k,v);await updatePackageLayout(form);
 const saved=templates.get('itemized_8kw') as Record<string,{qty:string;masterId:string}>;
 expect(saved.sixkw_pvcable).toEqual({masterId:'pvwire',qty:'75'});expect(saved.sixkw_dc_breaker.qty).toBe('3');expect(saved.sixkw_dc_spd.qty).toBe('3');expect(saved.sixkw_pvconn.qty).toBe('3');expect((templates.get('itemized_6kw') as Record<string,{qty:string}>).sixkw_pvcable.qty).toBe('50');
});

it('consolidates existing AC breaker rows only after saving the chosen type and quantity',async()=>{
 templates.set('itemized_8kw',{sixkw_ac_breaker:{masterId:'ac',qty:'2'},sixkw_ac_mccb:{masterId:'ac_mccb_63a',qty:'3'}});
 tx.component.findUniqueOrThrow.mockResolvedValueOnce({unit:'piece',category:'Electrical_Protection',name:'AC MCCB 63 A'} as never);
 const form=new FormData();for(const [key,value] of Object.entries({size:'8',id:'sixkw_ac_breaker',masterId:'ac_mccb_63a',qty:'3'}))form.set(key,value);
 await updateItemized(form);
 const saved=templates.get('itemized_8kw') as Record<string,{qty:string;masterId:string}>;
 expect(saved.sixkw_ac_breaker).toEqual({masterId:'ac_mccb_63a',qty:'3'});
 expect(saved.sixkw_ac_mccb).toEqual({masterId:'ac_mccb_63a',qty:'0'});
});
