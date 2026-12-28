import {z} from 'zod';
import {masterId} from './itemized-master';
import {sixKwReference,sixKwBaselineNotes} from './six-kw-reference';
import {balancedRows,commercial,mounting} from './calculations';
import type {Catalog,CostLine,CostingInput} from './costing';
const decimal=z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/);
const row=z.object({id:z.string().min(1),qty:decimal,price:decimal.or(z.literal(''))});
export type ItemizedRow=z.infer<typeof row>;
const amount=(s:string)=>{const [a,b='']=s.split('.');return BigInt(a)*100n+BigInt((b+'00').slice(0,2))};
export function parseSixKwRows(value:unknown):ItemizedRow[]{
 const rows=z.array(row).max(sixKwReference.length).parse(value);const expected=new Set(sixKwReference.map(x=>x.id));
 if(new Set(rows.map(x=>x.id)).size!==rows.length||rows.some(x=>!expected.has(x.id as typeof sixKwReference[number]['id'])))throw new Error('The materials list is invalid.');
 const optional=new Set(['sixkw_pv_positive','sixkw_pv_negative','sixkw_ac_line','sixkw_ac_neutral','sixkw_ac_mccb']);
 const found=new Map(rows.map(x=>[x.id,x]));return sixKwReference.map(spec=>{const existing=found.get(spec.id);if(existing)return existing;if(optional.has(spec.id))return {id:spec.id,qty:'0',price:''};throw new Error('The materials list is incomplete.');});
}
export function parseSixKwPayload(value:unknown,catalog:Catalog):ItemizedRow[]{if(value===undefined||value===null||value==='')return sixKwStartingRows(catalog);if(typeof value!=='string'||value.length>30000)throw new Error('Invalid itemized materials.');return parseSixKwRows(JSON.parse(value));}
export const isSixKwHybrid=(catalog:Catalog,id:string)=>catalog.components.some(c=>c.id===id&&c.category==='Inverters'&&c.kw===6&&c.type==='Hybrid');
export const isEightKwHybrid=(catalog:Catalog,id:string)=>catalog.components.some(c=>c.id===id&&c.category==='Inverters'&&c.kw===8&&c.type==='Hybrid');
export const isTenKwHybrid=(catalog:Catalog,id:string)=>catalog.components.some(c=>c.id===id&&c.category==='Inverters'&&c.kw===10&&c.type==='Hybrid');
export const isItemizedHybrid=(catalog:Catalog,id:string)=>catalog.components.some(c=>c.id===id&&c.category==='Inverters'&&c.type==='Hybrid'&&Boolean(c.kw&&([6,8,10].includes(c.kw)||catalog.packageDefaults?.[String(c.kw)])));
export function catalogForInverter(catalog:Catalog,id:string,packageKey?:string):Catalog {
 const inverter=catalog.components.find(c=>c.id===id);const size=inverter?.kw??6;
 if(packageKey==='10plus'&&(size!==10||inverter?.type!=='Hybrid'))throw new Error('10 kW+ requires a 10 kW hybrid inverter.');
 if(packageKey&&packageKey.endsWith('plus')&&Number(packageKey.slice(0,-4))!==size)throw new Error('Package and inverter sizes do not match.');
 if(packageKey&&!packageKey.endsWith('plus')&&Number(packageKey)!==size)throw new Error('Package and inverter sizes do not match.');
 if(size===6)return catalog;
 const saved=catalog.packageDefaults?.[packageKey??String(size)]??(size===8?catalog.itemizedDefaults8:packageKey==='10plus'?catalog.itemizedDefaults10Plus:size===10?catalog.itemizedDefaults10:undefined);
 if((packageKey==='10plus'||size>10)&&!saved)throw new Error('Package configuration is not available.');
 return {...catalog,itemizedDefaults:{...Object.fromEntries(sixKwReference.map(x=>[x.id,{masterId:masterId(x.id),qty:x.id==='sixkw_panel'?(size===8?'14':'18'):x.qty}])),...saved}};
}
const batteryId:Record<string,string>={Deye:'battery_deye_se_f16',GoodWe:'battery_gw',Solis:'battery',Sungrow:'battery_sungrow_pending'};
export function sixKwStartingRows(catalog:Catalog,inverterId='inv6',selectedBatteryId?:string):ItemizedRow[]{
 const inverter=catalog.components.find(c=>c.id===inverterId);const battery=selectedBatteryId?selectedBatteryId:batteryId[inverter?.brand??''];
 const prices=new Map(catalog.prices.map(p=>[p.id,p]));
 return sixKwReference.map(x=>{const selected=catalog.itemizedDefaults?.[x.id];const target=x.id==='sixkw_inverter'?inverterId:x.id==='sixkw_battery'?(battery??''):selected?.masterId??masterId(x.id);const price=prices.get(target)?.price;return {id:x.id,qty:selected?.qty??x.qty,price:price==null?'':String(price)}});
}
export function calculateSixKw(catalog:Catalog,input:CostingInput,rawRows:unknown){
 const group=input.groups[0];if(!Number.isSafeInteger(input.panels)||input.panels<1||!Number.isSafeInteger(group?.batteries)||group.batteries<0||input.strings!==null&&(!Number.isSafeInteger(input.strings)||input.strings<1))throw new Error('Invalid project configuration.');if(input.groups.length!==1||!isItemizedHybrid(catalog,group.componentId)||group.quantity!==1)throw new Error('This itemized reference requires one supported hybrid inverter.');
 const rows=parseSixKwRows(rawRows);const map=new Map(rows.map(r=>[r.id,r]));
 const layout=mounting(input.rows,1134);if(input.rows.reduce((a,b)=>a+b,0)!==input.panels)throw new Error('Panel rows must add up to the panel quantity.');
 const lines:CostLine[]=sixKwReference.map(spec=>{const r=map.get(spec.id)!;const role='role' in spec?spec.role:null;const q=role==='inverter'?'1':role==='panel'?String(input.panels):role==='battery'||spec.id==='sixkw_battery_protection'?String(group.batteries):r.qty;const q100=amount(q),cents=r.price===''?null:amount(r.price);const subtotal=cents===null?null:(q100*cents+50n)/100n;const inv=catalog.components.find(c=>c.id===group.componentId);const itemId=role==='inverter'?group.componentId:role==='battery'?(input.batteryId?input.batteryId:batteryId[inv?.brand??'']):catalog.itemizedDefaults?.[spec.id]?.masterId??masterId(spec.id);const item=catalog.prices.find(p=>p.id===itemId);const chosen=catalog.components.find(c=>c.id===itemId); return {key:spec.id,id:spec.id,name:(role==='inverter'||role==='battery')?(chosen?.name??'Battery model and price pending'):chosen&&(chosen.id!==masterId(spec.id)||['sixkw_dc_breaker','sixkw_dc_spd','sixkw_ac_spd'].includes(spec.id))?`${spec.name} — ${chosen.name}`:spec.name,category:'category' in spec?spec.category:'Itemized_6kW',unit:spec.unit,autoQuantity:Number(spec.qty),quantity:Number(q),autoUnitCentavos:item?.price==null?null:amount(String(item.price)),unitCentavos:cents,subtotal,priceStatus:item?.status??'Estimated',priceSource:item?.source,overridden:r.price!==(item?.price==null?spec.price:String(item.price))||q!==spec.qty}});
 const missing=lines.filter(l=>l.quantity>0&&l.unitCentavos===null);const direct=lines.reduce((sum,l)=>sum+(l.subtotal??0n),0n);
 const terms=input.commercial??{contingencyBps:0n,extra:0n,markup:{kind:'percentage' as const,bps:2500n},discount:0n,vatBps:0n,roundTo:500000n};
 const warnings=[...sixKwBaselineNotes];if(missing.length)warnings.unshift('One or more required itemized prices are pending.');
 return {lines,layout,totalInverters:1,batteryCount:group.batteries,pvWatts:input.panels*620,missing,warnings,confirmable:false,financials:commercial({direct,...terms})};
}
export {balancedRows};
