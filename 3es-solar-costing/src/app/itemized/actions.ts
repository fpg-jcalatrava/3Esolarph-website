'use server';
import {z} from 'zod';
import {Prisma} from '@prisma/client';
import {revalidatePath} from 'next/cache';
import {authenticated} from '../../server/auth';
import {db} from '../../server/db';
import {sixKwReference} from '../../lib/six-kw-reference';
import {masterId} from '../../lib/itemized-master';
import {mountingSuggestions,updateMountingRows} from '../../lib/mounting-quantities';
import {stringMaterialQuantities} from '../../lib/string-materials';
import {isAcBreakerSlot,isAcBreakerComponent} from '../../lib/ac-breaker-options';
import {isDcMcbSlot,isDcMcbComponent} from '../../lib/dc-mcb-options';
import {batteryMaterialIds,updateBatteryMaterials} from '../../lib/battery-materials';
const input=z.object({size:z.enum(['6','8','10','10plus','12','12plus','16','18']).default('6'),id:z.string(),masterId:z.string().min(1).max(100),qty:z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/)});
const canonicalUnit=(u:string)=>['pc','piece','unit','panel'].includes(u.toLowerCase())?'piece':u.toLowerCase();
export async function updateItemized(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');const p=input.parse(Object.fromEntries(form));const spec=sixKwReference.find(x=>x.id===p.id);if(!spec)throw new Error('Unknown itemized component');
 if('role' in spec&&(!Number.isSafeInteger(Number(p.qty))||(spec.role==='inverter'&&Number(p.qty)!==1)||(spec.role==='panel'&&(Number(p.qty)<1||Number(p.qty)>1000))||(spec.role==='battery'&&Number(p.qty)>100)))throw new Error('Invalid equipment quantity.');
 if('role' in spec&&spec.role!=='battery'&&p.masterId!==masterId(spec.id))throw new Error('Core equipment must use its configured master component.');
 await db.$transaction(async tx=>{const target=await tx.component.findUniqueOrThrow({where:{id:p.masterId}});if(spec.id==='sixkw_battery'&&target.category!=='Batteries')throw new Error('Choose a battery from Master Pricing.');if(canonicalUnit(target.unit)!==canonicalUnit(spec.unit))throw new Error('Choose a master component with the same unit.');if(isAcBreakerSlot(p.id)&&!isAcBreakerComponent(target))throw new Error('Choose an AC MCB or AC MCCB.');if(isDcMcbSlot(p.id)&&!isDcMcbComponent(target))throw new Error('Choose a DC MCB.');if(p.masterId.startsWith('legacy_allowance_')||masterId(p.masterId)!==p.masterId)throw new Error('Choose an active master component.');const templateId=`itemized_${p.size}kw`;const stored=await tx.packageTemplate.findUnique({where:{id:templateId}});const data=stored?.data&&typeof stored.data==='object'&&!Array.isArray(stored.data)?stored.data as Record<string,unknown>:{};const next:Record<string,unknown>={...data,[p.id]:{masterId:p.masterId,qty:p.qty}};
 if(p.id==='sixkw_battery_protection')next[p.id]={masterId:p.masterId,qty:(data.sixkw_battery as {qty?:string}|undefined)?.qty??'1'};
 if(p.id==='sixkw_ac_breaker'){const previous=data.sixkw_ac_mccb as {masterId?:string}|undefined;next.sixkw_ac_mccb={masterId:previous?.masterId??masterId('sixkw_ac_mccb'),qty:'0'};}
 if(p.id==='sixkw_battery'){
  const previous=Number((data.sixkw_battery as {qty?:string}|undefined)?.qty??'1');
  if(previous!==Number(p.qty)){
   const reference=sixKwReference.map(x=>({id:x.id,qty:x.qty,price:x.price}));
   const current=reference.map(row=>({...row,qty:(data[row.id] as {qty?:string}|undefined)?.qty??row.qty}));
   const basis=previous>0?current:reference;
   for(const row of updateBatteryMaterials(current,basis,previous,Number(p.qty)))if(batteryMaterialIds.includes(row.id as typeof batteryMaterialIds[number])){const existing=data[row.id] as {masterId?:string}|undefined;next[row.id]={masterId:existing?.masterId??masterId(row.id),qty:row.qty};}
  }
 }
 if(p.id==='sixkw_panel'){
  const base=sixKwReference.map(x=>({id:x.id,qty:x.qty,price:x.price}));
  const oldPanel=Number((data.sixkw_panel as {qty?:string}|undefined)?.qty??((p.size==='10'||p.size==='10plus')?'18':p.size==='8'?'14':'10'));
  const layout=await tx.packageTemplate.findUnique({where:{id:`layout_${p.size}kw`}});const configuredRows=Number((layout?.data as {rows?:number}|null)?.rows??((p.size==='10'||p.size==='10plus')?3:2));if(configuredRows>Number(p.qty))throw new Error('Panel rows cannot exceed the default number of panels.');const before={panels:oldPanel,rows:Math.min(configuredRows,oldPanel)},after={panels:Number(p.qty),rows:configuredRows};
  const suggestions=mountingSuggestions(base,before.panels,before.rows)??{};
  const current=base.map(row=>({...row,qty:(data[row.id] as {qty?:string}|undefined)?.qty??suggestions[row.id]??row.qty}));
  for(const row of updateMountingRows(current,base,before,after))if(row.qty!==current.find(x=>x.id===row.id)?.qty){const existing=data[row.id] as {masterId?:string}|undefined;next[row.id]={masterId:existing?.masterId??masterId(row.id),qty:row.qty};}
 }
 await tx.packageTemplate.upsert({where:{id:templateId},create:{id:templateId,data:next as Prisma.InputJsonValue},update:{data:next as Prisma.InputJsonValue}});await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'ITEMIZED_REFERENCE_UPDATED',target:p.id,details:{masterId:p.masterId,qty:p.qty}}})},{isolationLevel:'Serializable'});
 revalidatePath('/itemized');revalidatePath('/');
}

export async function updatePackageLayout(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');
 const parsed=z.object({size:z.enum(['6','8','10','10plus','12','12plus','16','18']),rows:z.coerce.number().int().min(1).max(1000),strings:z.coerce.number().int().min(1).max(6)}).parse(Object.fromEntries(form));
 const templateId=`layout_${parsed.size}kw`;
 await db.$transaction(async tx=>{
  if(['6','8','10','10plus','12','12plus','16','18'].includes(parsed.size)){
   const template=await tx.packageTemplate.findUnique({where:{id:`itemized_${parsed.size}kw`}});
   const defaults=template?.data as Record<string,{qty?:string}>|undefined;
   const panels=Number(defaults?.sixkw_panel?.qty??(parsed.size==='6'?10:parsed.size==='8'?14:18));
   if(parsed.rows>panels)throw new Error('Panel rows cannot exceed the default number of panels.');
   const previous=await tx.packageTemplate.findUnique({where:{id:templateId}});
   const oldRows=Number((previous?.data as {rows?:number}|null)?.rows??((parsed.size==='10'||parsed.size==='10plus')?3:2));
   const base=sixKwReference.map(x=>({id:x.id,qty:x.qty,price:x.price}));
   const old=mountingSuggestions(base,panels,Math.min(oldRows,panels))??{};
   const current=base.map(row=>({...row,qty:defaults?.[row.id]?.qty??old[row.id]??row.qty}));
   const next:Record<string,unknown>={...(defaults??{})};
   const oldStrings=Number((previous?.data as {strings?:number}|null)?.strings??2);
   if(parsed.strings!==oldStrings){const split=['sixkw_pv_positive','sixkw_pv_negative'].some(id=>Number(defaults?.[id]?.qty??0)>0);for(const [id,qty] of Object.entries(stringMaterialQuantities(parsed.strings))){const original=defaults?.[id] as {masterId?:string}|undefined;next[id]={masterId:original?.masterId??masterId(id),qty:split&&id==='sixkw_pvcable'?'0':qty};}}
   for(const row of updateMountingRows(current,base,{panels,rows:Math.min(oldRows,panels)},{panels,rows:parsed.rows}))if(row.qty!==current.find(x=>x.id===row.id)?.qty){const original=defaults?.[row.id] as {masterId?:string}|undefined;next[row.id]={masterId:original?.masterId??masterId(row.id),qty:row.qty};}
   await tx.packageTemplate.upsert({where:{id:`itemized_${parsed.size}kw`},create:{id:`itemized_${parsed.size}kw`,data:next as Prisma.InputJsonValue},update:{data:next as Prisma.InputJsonValue}});

  }
  await tx.packageTemplate.upsert({where:{id:templateId},create:{id:templateId,data:{rows:parsed.rows,strings:parsed.strings}},update:{data:{rows:parsed.rows,strings:parsed.strings}}});
  await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PACKAGE_LAYOUT_UPDATED',target:templateId,details:{rows:parsed.rows,strings:parsed.strings}}});
 },{isolationLevel:'Serializable'});
 revalidatePath('/itemized');revalidatePath('/');
}

export async function initializePackage(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');
 const size=z.enum(['12','12plus','16','18']).parse(form.get('size'));
 const sourceSize=z.enum(['scratch','6','8','10','10plus','12','12plus','16','18']).parse(form.get('sourceSize'));
 if(size===sourceSize)throw new Error('Choose a different source package.');
 await db.$transaction(async tx=>{
  const existing=await tx.packageTemplate.findUnique({where:{id:`itemized_${size}kw`}});
  if(existing)throw new Error('Package draft already exists.');
  if(sourceSize==='scratch'){
   const blank=Object.fromEntries(sixKwReference.map(spec=>[spec.id,{masterId:masterId(spec.id),qty:spec.id==='sixkw_inverter'?'1':'0'}]));
   await tx.packageTemplate.create({data:{id:`itemized_${size}kw`,data:blank}});
   await tx.packageTemplate.upsert({where:{id:`layout_${size}kw`},create:{id:`layout_${size}kw`,data:{rows:1,strings:1}},update:{}});
  }else{
   if(['12','12plus','16','18'].includes(sourceSize)){
    const status=await tx.packageTemplate.findUnique({where:{id:`available_${sourceSize}kw`}});
    if(!(status?.data as {enabled?:boolean}|null)?.enabled)throw new Error('Choose a completed package.');
   }
   const source=await tx.packageTemplate.findUniqueOrThrow({where:{id:`itemized_${sourceSize}kw`}});
   const layout=await tx.packageTemplate.findUnique({where:{id:`layout_${sourceSize}kw`}});
   const commercial=await tx.commercialDefaults.findUnique({where:{id:sourceSize==='10plus'?1010:sourceSize==='12plus'?1012:Number(sourceSize)}})??await tx.commercialDefaults.findUnique({where:{id:1}});
   await tx.packageTemplate.create({data:{id:`itemized_${size}kw`,data:source.data as Prisma.InputJsonValue}});
   await tx.packageTemplate.upsert({where:{id:`layout_${size}kw`},create:{id:`layout_${size}kw`,data:(layout?.data??{rows:['10','10plus'].includes(sourceSize)?3:2,strings:2}) as Prisma.InputJsonValue},update:{}});
   if(commercial)await tx.commercialDefaults.upsert({where:{id:size==='12plus'?1012:Number(size)},create:{id:size==='12plus'?1012:Number(size),version:1,settings:commercial.settings as Prisma.InputJsonValue},update:{}});
  }
  await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PACKAGE_DRAFT_CREATED',target:`itemized_${size}kw`,details:{sourceSize}}});
 },{isolationLevel:'Serializable'});
 revalidatePath('/itemized');revalidatePath('/');
}
export async function setPackageAvailability(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');
 const size=z.enum(['12','12plus','16','18']).parse(form.get('size'));const enabled=form.get('enabled')==='true';
 await db.$transaction(async tx=>{
  const template=await tx.packageTemplate.findUnique({where:{id:`itemized_${size}kw`}});const layout=await tx.packageTemplate.findUnique({where:{id:`layout_${size}kw`}});const commercial=await tx.commercialDefaults.findUnique({where:{id:size==='12plus'?1012:Number(size)}});
  const d=template?.data as Record<string,{qty?:string}>|undefined;const l=layout?.data as {rows?:number;strings?:number}|undefined;
  if(enabled&&(!d||!l||!commercial||!Number(d.sixkw_panel?.qty)||d.sixkw_battery?.qty===undefined||!l.rows||!l.strings))throw new Error('Save panel quantity, battery quantity, layout and commercial defaults first.');
  await tx.packageTemplate.upsert({where:{id:`available_${size}kw`},create:{id:`available_${size}kw`,data:{enabled}},update:{data:{enabled}}});
 });
 revalidatePath('/itemized');revalidatePath('/');
}

export async function updatePackageInverter(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');
 const {size,inverter}=z.object({size:z.enum(['6','8','10','10plus','12','12plus','16','18']),inverter:z.string().min(1).max(100)}).parse(Object.fromEntries(form));
 await db.$transaction(async tx=>{
  const component=await tx.component.findUniqueOrThrow({where:{id:inverter}});
  const details=component.details as {kw?:number;type?:string}|null;
  const kw=Number(size.replace('plus',''));
  if(component.category!=='Inverters'||Number(details?.kw)!==kw||details?.type!=='Hybrid')throw new Error('Choose a matching hybrid inverter.');
  await tx.packageTemplate.upsert({where:{id:`inverter_${size}kw`},create:{id:`inverter_${size}kw`,data:{inverter}},update:{data:{inverter}}});
  await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PACKAGE_INVERTER_UPDATED',target:`inverter_${size}kw`,details:{inverter}}});
 });
 revalidatePath('/itemized');revalidatePath('/');
}
