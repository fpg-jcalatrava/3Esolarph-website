'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticated } from '../../server/auth';
import { db } from '../../server/db';
import {componentCategories,componentDetails,componentEntrySchema,editableCategoryTransition,resolvedComponentName,stringConfigurationSchema,stringConfiguration} from '../../lib/component-entry';
import {pricingCategory} from '../../lib/pricing-categories';
import {sixKwReference} from '../../lib/six-kw-reference';
import {masterId} from '../../lib/itemized-master';
const input=z.object({id:z.string().min(1).max(100),pesos:z.coerce.number().int().min(0).max(100000000),status:z.enum(['Default','Estimated','Pending']),source:z.string().trim().max(300)});
export async function updatePrice(form:FormData) {
 if(!await authenticated())throw new Error('Unauthorized');
 const {id,pesos,status,source}=input.parse(Object.fromEntries(form));
 await db.$transaction(async tx=>{await tx.component.findUniqueOrThrow({where:{id}});await tx.supplierPrice.updateMany({where:{componentId:id,supersededAt:null},data:{supersededAt:new Date()}});await tx.supplierPrice.create({data:{componentId:id,amountCentavos:status==='Pending'?null:BigInt(pesos)*100n,status,source:source||null}});await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PRICE_UPDATED',target:id,details:{status,source,pesos:status==='Pending'?null:pesos}}});},{isolationLevel:'Serializable'});
 revalidatePath('/pricing'); revalidatePath('/');
}

export async function createComponent(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');
 const values=Object.fromEntries(form);const data=componentEntrySchema.parse(values);const pvConfig=stringConfiguration(stringConfigurationSchema.parse(values));if(pvConfig&&data.category!=='Inverters')throw new Error('PV string limits apply only to inverters.');
 const id=`custom_${crypto.randomUUID()}`;
 await db.$transaction(async tx=>{const component={id,name:resolvedComponentName(data),category:data.category,unit:data.unit,...(data.brand?{brand:data.brand}:{})};await tx.component.create({data:{...component,details:{...componentDetails(id,data),...(pvConfig?{pvStringLimit:pvConfig}:{})}}});await tx.supplierPrice.create({data:{componentId:id,amountCentavos:data.status==='Pending'?null:BigInt(data.pesos)*100n,status:data.status,source:data.source||null}});await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'COMPONENT_CREATED',target:id,details:{...data}}});});
 revalidatePath('/pricing');revalidatePath('/itemized');revalidatePath('/prebuilt');revalidatePath('/solar-planner');revalidatePath('/agent-calculator');revalidatePath('/');
}

export async function updateComponentDetails(form:FormData){
 const user=await authenticated();if(!user)throw new Error('Unauthorized');
 const positive=(max:number,integer=false)=>z.preprocess(v=>v===''||v===undefined?undefined:v,z.coerce.number().min(integer?1:0.01).max(max).refine(v=>!integer||Number.isInteger(v)).optional());
 const values=Object.fromEntries(form);
 const pvConfig=stringConfiguration(stringConfigurationSchema.parse(values));
 const priceInput=form.has('priceVersion')?z.object({priceVersion:z.string().max(100),pesos:z.string().trim().regex(/^\d{1,9}(?:\.\d{1,2})?$/).transform(value=>{const [whole,fraction='']=value.split('.');return BigInt(whole)*100n+BigInt((fraction+'00').slice(0,2));}).refine(value=>value<=10000000000n),status:z.enum(['Default','Estimated','Pending']),source:z.string().trim().max(300)}).parse(values):undefined;
 const data=z.object({id:z.string().min(1).max(100),category:z.enum(componentCategories),componentName:z.string().trim().max(120).optional(),model:z.string().trim().max(100),brand:z.string().trim().max(80).optional(),unit:z.string().trim().min(1).max(30).optional(),kw:positive(1000),type:z.enum(['','Hybrid','Grid-tied']).optional(),ah:positive(10000),voltage:positive(2000),watts:positive(10000,true),width:positive(10000,true)}).parse(Object.fromEntries(form));
 await db.$transaction(async tx=>{const item=await tx.component.findUniqueOrThrow({where:{id:data.id}});
  if((data.category!==item.category&&pricingCategory(item.id,item.category)!==item.category)||!editableCategoryTransition(item.category,data.category))throw new Error('This component category cannot be changed here.');
  if(data.brand!==undefined&&!data.brand&&['Inverters','Batteries'].includes(data.category))throw new Error('Brand is required for this equipment.');
  if(data.componentName!==undefined&&(data.componentName.length===1||(!data.componentName&&(!['Inverters','Batteries'].includes(data.category)||!data.model))))throw new Error('Enter a component name, or provide an equipment model.');
  const nextName=data.componentName===undefined?undefined:(data.componentName||data.model);
  const details=item.details;if(!details||typeof details!=='object'||Array.isArray(details))throw new Error('Invalid component details.');
  if(pvConfig&&data.category!=='Inverters')throw new Error('PV string limits apply only to inverters.');
  const allowedUnits=['piece','meter','set','pair','lot','roll'];
  if(data.unit!==undefined&&data.unit!==item.unit){
   if(!allowedUnits.includes(data.unit))throw new Error('Invalid unit.');
   const templates=await tx.packageTemplate.findMany({select:{data:true}});
   const references=(value:unknown):boolean=>typeof value==='string'?value===item.id:Array.isArray(value)?value.some(references):Boolean(value&&typeof value==='object'&&Object.values(value).some(references));
   if(sixKwReference.some(spec=>masterId(spec.id)===item.id)||templates.some(template=>references(template.data)))throw new Error('This unit is used by a package. Update package references before changing it.');
  }
  const specKeys=data.category==='Inverters'?['kw','type'] as const:data.category==='Batteries'?['ah','voltage'] as const:data.category==='Solar_Panels'?['watts','width'] as const:[];
  for(const key of ['kw','type','ah','voltage','watts','width'] as const)if(data[key]!==undefined&&!specKeys.includes(key as never))throw new Error('Specification does not match component category.');
  const updated={...details,category:data.category,...(data.model?{model:data.model}:{})};if(!data.model)delete (updated as Record<string,unknown>).model;
  if(nextName!==undefined)(updated as Record<string,unknown>).name=nextName;
  const identityChanged=data.category==='Inverters'&&((nextName!==undefined&&nextName!==item.name)||(data.brand!==undefined&&data.brand!==(item.brand??''))||data.model!==(typeof details.model==='string'?details.model:'')||(data.kw!==undefined&&data.kw!==details.kw)||(data.type!==undefined&&data.type!==details.type));
  if(pvConfig)(updated as Record<string,unknown>).pvStringLimit=identityChanged?{...pvConfig,status:'provisional',source:''}:pvConfig;
  else if(identityChanged)(updated as Record<string,unknown>).pvStringLimit={max:null,status:'provisional',source:''};
  if(data.unit!==undefined)(updated as Record<string,unknown>).unit=data.unit;
  for(const key of specKeys)if(data[key]!==undefined)(updated as Record<string,unknown>)[key]=data[key];
  if(data.category==='Batteries'&&((data.ah!==undefined&&data.ah!==details.ah)||(data.voltage!==undefined&&data.voltage!==details.voltage)))delete (updated as Record<string,unknown>).nominalKwh;
  if(data.brand!==undefined){if(data.brand)(updated as Record<string,unknown>).brand=data.brand;else delete (updated as Record<string,unknown>).brand;}
  if(priceInput){
   const current=await tx.supplierPrice.findFirst({where:{componentId:item.id,supersededAt:null},orderBy:{effectiveAt:'desc'}});
   if((current?.id??'')!==priceInput.priceVersion)throw new Error('Price changed in another session. Reload and try again.');
   const amount=priceInput.status==='Pending'?null:priceInput.pesos;
   if(!current||current.amountCentavos!==amount||current.status!==priceInput.status||(current.source??'')!==priceInput.source){
    await tx.supplierPrice.updateMany({where:{componentId:item.id,supersededAt:null},data:{supersededAt:new Date()}});
    await tx.supplierPrice.create({data:{componentId:item.id,amountCentavos:amount,status:priceInput.status,source:priceInput.source||null,...(current?.supplierId?{supplierId:current.supplierId}:{}),...(current?.vatStatus?{vatStatus:current.vatStatus}:{})}});
    await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PRICE_UPDATED',target:item.id,details:{status:priceInput.status,source:priceInput.source,pesos:priceInput.status==='Pending'?null:Number(priceInput.pesos)/100}}});
   }
  }
  await tx.component.update({where:{id:item.id},data:{category:data.category,...(data.unit!==undefined?{unit:data.unit}:{}),...(nextName!==undefined?{name:nextName}:{}),...(data.brand!==undefined?{brand:data.brand||null}:{}),details:updated}});
  await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'COMPONENT_DETAILS_UPDATED',target:item.id,details:{previousCategory:item.category,category:data.category,model:data.model||null,...(pvConfig?{pvStringLimit:identityChanged?{...pvConfig,status:'provisional',source:''}:pvConfig}:{}),...(data.unit!==undefined?{previousUnit:item.unit,unit:data.unit}:{}),...Object.fromEntries(specKeys.filter(key=>data[key]!==undefined).map(key=>[key,{previous:details[key]??null,value:data[key]}])),...(data.componentName!==undefined?{previousName:item.name,name:nextName}:{}),...(data.brand!==undefined?{previousBrand:item.brand,brand:data.brand||null}:{})}}});
 },{isolationLevel:'Serializable'});
 revalidatePath('/pricing');revalidatePath('/itemized');revalidatePath('/prebuilt');revalidatePath('/solar-planner');revalidatePath('/agent-calculator');revalidatePath('/');
}
