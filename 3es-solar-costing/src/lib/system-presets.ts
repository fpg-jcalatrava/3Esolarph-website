import {z} from 'zod';
import {inverterStringLimit,type InverterStringComponent} from './inverter-strings';
const presetSchema=z.object({id:z.string().min(1),panels:z.number().int().min(1).max(1000),rows:z.number().int().min(1).max(1000),strings:z.number().int().min(1).max(1000).nullable(),batteries:z.number().int().min(0).max(100)}).refine(p=>p.rows<=p.panels);
export type SystemPreset=z.infer<typeof presetSchema>;
export type SystemValues={inverter:string;panels:string;rows:string;strings:string;batteries:string};
export function readPresets(records:{id:string;data:unknown}[]):SystemPreset[] {
 return records.flatMap(record=>{const parsed=presetSchema.safeParse(record.data);return parsed.success&&parsed.data.id===record.id?[parsed.data]:[]});
}
export function valuesForInverter(id:string,presets:SystemPreset[]):SystemValues {
 const p=presets.find(x=>x.id===id);
 return {inverter:id,panels:p?String(p.panels):'',rows:p?String(p.rows):'',strings:p?.strings==null?'':String(p.strings),batteries:p?String(p.batteries):''};
}

export function applyItemizedEquipmentDefaults(presets:SystemPreset[],defaults?:Record<string,{qty:string}>):SystemPreset[]{return presets.map(p=>{if(!['inv6','inv10','inv16','sungrow_mg6rl'].includes(p.id))return p;const panel=Number(defaults?.sixkw_panel?.qty??p.panels),battery=Number(defaults?.sixkw_battery?.qty??p.batteries);if(!Number.isSafeInteger(panel)||panel<1||panel>1000||!Number.isSafeInteger(battery)||battery<0||battery>100)throw new Error('Invalid 6 kW equipment defaults');return {...p,panels:panel,rows:Math.min(p.rows,panel),strings:['inv6','inv10','inv16','sungrow_mg6rl'].includes(p.id)?2:p.strings,batteries:battery}})}

/** Reuse the original 8 kW system template for current hybrid inverter models. */
export function applyEightKwDefaults(presets:SystemPreset[],inverters:{id:string;category:string;kw?:number;type?:string}[],defaults?:Record<string,{qty:string}>):SystemPreset[]{
 const result=[...presets];
 const base=presets.find(p=>p.id==='deye_ref_8kw')??presets.find(p=>p.id==='inv7');
 if(!base)return result;
 for(const inverter of inverters){
  if(inverter.category!=='Inverters'||inverter.kw!==8||inverter.type!=='Hybrid')continue;
  const index=result.findIndex(p=>p.id===inverter.id);
  const existing=index>=0?result[index]:base;
  const panels=Number(defaults?.sixkw_panel?.qty??existing.panels);
  const batteries=Number(defaults?.sixkw_battery?.qty??existing.batteries);
  if(!Number.isSafeInteger(panels)||panels<1||panels>1000||!Number.isSafeInteger(batteries)||batteries<0||batteries>100)throw new Error('Invalid 8 kW equipment defaults');
  const next={...existing,id:inverter.id,panels,rows:Math.min(existing.rows,panels),batteries};
  if(index>=0)result[index]=next;else result.push(next);
 }
 return result;
}

export type PackageLayout={rows:number;strings:number};
export function applyPackageLayouts(presets:SystemPreset[],inverters:({id:string;kw?:number}&InverterStringComponent)[],layouts:Record<string,PackageLayout>):SystemPreset[]{
 return presets.map(p=>{const size=inverters.find(c=>c.id===p.id)?.kw;const layout=size===undefined?undefined:layouts[String(size)];if(!layout)return p;const limit=inverterStringLimit(p.id,inverters.find(c=>c.id===p.id));return {...p,rows:Math.min(layout.rows,p.panels),strings:limit&&layout.strings<=limit.max?layout.strings:null}});
}

export function applyTenKwDefaults(presets:SystemPreset[],inverters:{id:string;category:string;kw?:number;type?:string}[],defaults?:Record<string,{qty:string}>):SystemPreset[]{
 const result=[...presets];const base=presets.find(p=>p.id==='deye_ref_10kw')??presets.find(p=>p.id==='inv8');if(!base)return result;
 for(const inverter of inverters){if(inverter.category!=='Inverters'||inverter.kw!==10||inverter.type!=='Hybrid')continue;const index=result.findIndex(p=>p.id===inverter.id);const existing=index>=0?result[index]:base;const panels=Number(defaults?.sixkw_panel?.qty??18),batteries=Number(defaults?.sixkw_battery?.qty??existing.batteries);if(!Number.isSafeInteger(panels)||panels<1||panels>1000||!Number.isSafeInteger(batteries)||batteries<0||batteries>100)throw new Error('Invalid 10 kW equipment defaults');const next={...existing,id:inverter.id,panels,rows:Math.min(existing.rows,panels),batteries};if(index>=0)result[index]=next;else result.push(next)}return result;
}

/** Package defaults supply system quantities even without a legacy inverter preset. */
export function hasSystemDefaults(id:string,packageKey:string,presets:SystemPreset[],configurations?:Record<string,unknown>,plusDefaults?:unknown):boolean {
 return Boolean(configurations?.[packageKey]||(packageKey==='10plus'&&plusDefaults)||presets.some(p=>p.id===id));
}
