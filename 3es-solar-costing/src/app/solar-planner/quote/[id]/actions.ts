'use server';
import {z} from 'zod';
import {revalidatePath} from 'next/cache';
import {currentUser} from '../../../../server/auth';
import {db} from '../../../../server/db';
import {getCatalog,jsonSafe} from '../../../../server/catalog';
import {resolveBattery} from '../../../../lib/battery-selection';
import {catalogForInverter,sixKwStartingRows,isItemizedHybrid} from '../../../../lib/six-kw-itemized';
import {balancedRows,calculateProject} from '../../../../lib/costing';
import {commercialSchema,commercialTerms} from '../../../../lib/commercial-input';
import {mountingSuggestions} from '../../../../lib/mounting-quantities';
import {validateInverterStrings} from '../../../../lib/inverter-strings';
import {isSameSizeHybrid} from '../../../../lib/planner-inverter-selection';
import {energyEstimate,type SolarProfile} from '../../../../lib/solar-planner';
const schema=z.object({projectId:z.string().min(1).max(100),revision:z.coerce.number().int().min(1),inverter:z.string().min(1).max(100)});
type Snapshot={input:{packageKey?:string;groups:{componentId:string;quantity:number;batteries:number}[];panels:number;rows:number[];strings:number|null;itemized?:unknown};commercialSettings:unknown;solarEstimate?:SolarProfile};
async function applyPlannerSystem(form:FormData){
 const user=await currentUser();if(!user)throw new Error('Unauthorized');const p=schema.parse(Object.fromEntries(form));
 const project=await db.project.findUniqueOrThrow({where:{id:p.projectId},include:{revisions:{orderBy:{number:'desc'},take:1}}});
 if(user.role==='AGENT')throw new Error('Unauthorized');
 const revision=project.revisions[0];if(project.status!=='DRAFT'||!revision||revision.state!=='DRAFT'||revision.number!==p.revision)throw new Error('This proposal changed. Reload and try again.');
 const previous=revision.snapshot as unknown as Snapshot;if(previous.input.groups.length!==1||previous.input.groups[0].quantity!==1||!previous.input.itemized)throw new Error('This system cannot be edited here.');
 const catalog=await getCatalog(),oldInverter=catalog.components.find(c=>c.id===previous.input.groups[0].componentId),newInverter=catalog.components.find(c=>c.id===p.inverter);
 if(!isSameSizeHybrid(oldInverter,newInverter)||!newInverter?.kw||!isItemizedHybrid(catalog,p.inverter))throw new Error('Choose a supported inverter of the same size.');
 const selected=catalogForInverter(catalog,p.inverter,previous.input.packageKey);
 const defaults=selected.itemizedDefaults;const layout=await db.packageTemplate.findUnique({where:{id:`layout_${previous.input.packageKey??newInverter.kw}kw`}});const savedLayout=layout?.data as {rows?:number;strings?:number}|null;
 const panels=Number(defaults?.sixkw_panel?.qty??(newInverter.kw===6?10:newInverter.kw===8?14:18));const batteryCount=Number(defaults?.sixkw_battery?.qty??1);const panelRows=Number(savedLayout?.rows??(newInverter.kw>=10?3:2));const strings=Number(savedLayout?.strings??2);
 if(!Number.isSafeInteger(panels)||panels<1||!Number.isSafeInteger(batteryCount)||batteryCount<0||!Number.isSafeInteger(panelRows)||panelRows<1||panelRows>panels||!Number.isSafeInteger(strings)||strings<1||strings>6||panels*620>newInverter.kw*1600)throw new Error('Package defaults need review for this inverter.');
 validateInverterStrings(p.inverter,strings,newInverter);
 const presetId=defaults?.sixkw_battery?.masterId;const preset=catalog.components.find(c=>c.id===presetId&&c.category==='Batteries');
 const defaultByBrand:Record<string,string>={Deye:'battery_deye_se_f16',GoodWe:'battery_gw',Sungrow:'battery_sungrow_pending'};
 const selectedId=preset&&(newInverter.brand==='Solis'||preset.brand?.toLowerCase()===newInverter.brand?.toLowerCase())?preset.id:defaultByBrand[newInverter.brand??''];
 const batteryId=resolveBattery(catalog,p.inverter,selectedId,batteryCount);if(batteryCount>0&&!batteryId)throw new Error('A suitable package battery must be configured for this inverter.');
 const base=sixKwStartingRows(selected,p.inverter,batteryId),mounting=mountingSuggestions(base,panels,panelRows);if(!mounting)throw new Error('Package panel layout needs review.');
 const rows=base.map(row=>({...row,qty:mounting[row.id]??row.qty}));
 const settings=commercialSchema.parse(previous.commercialSettings),input={packageKey:previous.input.packageKey,batteryId,groups:[{componentId:p.inverter,quantity:1,batteries:batteryCount}],panelId:'panel',panels,rows:balancedRows(panels,panelRows),strings,itemized:rows,commercial:commercialTerms(settings)};
 const calculation=calculateProject(catalog,input);if(calculation.missing.length)throw new Error('One or more component prices are pending.');
 let solarEstimate=previous.solarEstimate;
 if(solarEstimate){const battery=catalog.components.find(c=>c.id===batteryId) as (typeof catalog.components[number]&{nominalKwh?:number;ah?:number;voltage?:number})|undefined;const capacity=Number(battery?.nominalKwh??(battery?.ah&&battery?.voltage?battery.ah*battery.voltage/1000:0));if(batteryCount>0&&!(capacity>0))throw new Error('The selected battery capacity is not available.');const result=energyEstimate(solarEstimate,panels,620,batteryCount,capacity);solarEstimate={...solarEstimate,estimatedBill:result.bill,monthlySavings:result.savings,dailyGeneration:result.generation} as SolarProfile;}
 const snapshot=jsonSafe({version:'2.1.7',input,commercialSettings:settings,calculation,...(solarEstimate?{solarEstimate}:{}),createdAt:new Date().toISOString()});
 await db.$transaction(async tx=>{const latest=await tx.project.findUniqueOrThrow({where:{id:p.projectId},include:{revisions:{orderBy:{number:'desc'},take:1}}});if(latest.status!=='DRAFT'||latest.revisions[0]?.id!==revision.id||(user.role==='AGENT'&&latest.createdById!==user.id))throw new Error('This proposal changed. Reload and try again.');await tx.costingRevision.create({data:{projectId:p.projectId,number:revision.number+1,snapshot}});await tx.project.update({where:{id:p.projectId},data:{updatedAt:new Date()}});await tx.auditLog.create({data:{actorId:user.email,action:'PLANNER_SYSTEM_UPDATED',target:p.projectId,details:{revision:revision.number+1}}})},{isolationLevel:'Serializable'});
 revalidatePath(`/solar-planner/quote/${p.projectId}`);
 revalidatePath(`/projects/${p.projectId}/approve`);
}

export async function updatePlannerSystem(form:FormData):Promise<{ok:boolean;error?:string}>{
 try{await applyPlannerSystem(form);return {ok:true}}catch(error){
  const known=['This proposal changed. Reload and try again.','This system cannot be edited here.','Choose a supported inverter of the same size.','Package defaults need review for this inverter.','A suitable package battery must be configured for this inverter.','One or more component prices are pending.','The selected battery capacity is not available.','Package panel layout needs review.'];
  const message=error instanceof Error?error.message:'';
  return {ok:false,error:known.includes(message)||message.startsWith('This inverter supports at most')?message:'Unable to update the system. Check the inverter, battery and package configuration or contact an admin.'};
 }
}
