'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { authenticated,currentUser,openPlanner,plannerProtectedFields } from '../../server/auth';
import { db } from '../../server/db';
import { getCatalog,jsonSafe } from '../../server/catalog';
import {energyEstimate} from '../../lib/solar-planner';
import {agentMaterialRows} from '../../lib/agent-calculation';
import {resolvePackageMatch,matchedPackageDefaults} from '../../server/package-match';
import {validateWholeCommercialAdjustments,validateWholeMaterialAdjustments} from '../../lib/whole-adjustments';
import {requireAvailableCalculatorInverter} from '../../lib/calculator-system-type';
import {resolveBattery} from '../../lib/battery-selection';
import { balancedRows,calculateProject } from '../../lib/costing';
import {commercialSchema,commercialTerms} from '../../lib/commercial-input';
import {parseSixKwPayload,sixKwStartingRows,isItemizedHybrid,catalogForInverter} from '../../lib/six-kw-itemized';
const data=z.object({name:z.string().trim().min(1).max(150),customer:z.string().trim().min(1).max(150),site:z.string().trim().max(300),email:z.union([z.string().trim().email().max(254),z.literal('')]).optional(),inverter:z.string().min(1).max(80),batteryId:z.string().max(100).optional(),packageKey:z.enum(['6','8','10','10plus','12','12plus','16','18']).optional(),panels:z.coerce.number().int().min(1).max(1000),rows:z.coerce.number().int().min(1).max(1000),strings:z.coerce.number().int().min(1).max(1000),batteries:z.coerce.number().int().min(0).max(100)});
export async function saveProject(form:FormData) {
  const user=await currentUser();if(!user)throw new Error('Unauthorized');
  const manualAgentFlow=form.get('intent')==='agent_quote';
  const plannerFlow=form.get('intent')==='planner_quote'||manualAgentFlow;
  if(user.role==='AGENT'&&!plannerFlow)throw new Error('Unauthorized');
  if(plannerFlow){const protectedFields=openPlanner(String(form.get('plannerToken')??'')),issued=Number(protectedFields.issuedAt);if(manualAgentFlow&&(protectedFields.flow!=='agent_calculator'||protectedFields.owner!==user.id))throw new Error('This estimate is unavailable.');if(!Number.isFinite(issued)||issued>Date.now()||Date.now()-issued>3600000)throw new Error('The recommendation expired. Please calculate it again.');for(const key of plannerProtectedFields)form.set(key,protectedFields[key]??(key==='minimumTotal'?'0':''));}
  const parsed=data.parse(Object.fromEntries(form));
  const commercialSettings=commercialSchema.parse(Object.fromEntries(form));
  if(!plannerFlow)validateWholeCommercialAdjustments(commercialSettings);
  const catalog=await getCatalog();
  requireAvailableCalculatorInverter(catalog,parsed.inverter);
  const batteryId=resolveBattery(catalog,parsed.inverter,parsed.batteryId,parsed.batteries);
  const selectedCatalog=plannerFlow?catalogForInverter(catalog,parsed.inverter,parsed.packageKey):catalog;
  const submittedRows=!manualAgentFlow&&isItemizedHybrid(catalog,parsed.inverter)?parseSixKwPayload(form.get('itemized'),selectedCatalog):undefined;
  if(!plannerFlow)validateWholeMaterialAdjustments(submittedRows);
  let trustedRows=plannerFlow&&submittedRows?submittedRows.map(row=>({...row,price:sixKwStartingRows(selectedCatalog,parsed.inverter,batteryId).find(x=>x.id===row.id)?.price??''})):submittedRows;
  if(manualAgentFlow){if(!parsed.packageKey)throw new Error('Package configuration is unavailable.');const layout=await db.packageTemplate.findUnique({where:{id:`layout_${parsed.packageKey}kw`}});const defaultStrings=Number((layout?.data as {strings?:number}|null)?.strings??2);trustedRows=agentMaterialRows(catalog,{...parsed,packageKey:parsed.packageKey,batteryId,defaultStrings});}
  const input={packageKey:parsed.packageKey,batteryId,groups:[{componentId:parsed.inverter,quantity:1,batteries:parsed.batteries}],panelId:'panel',panels:parsed.panels,rows:balancedRows(parsed.panels,parsed.rows),strings:parsed.strings,costModel:isItemizedHybrid(catalog,parsed.inverter)?(catalog.components.find(c=>c.id===parsed.inverter)?.kw===10?'ten-kw-itemized' as const:catalog.components.find(c=>c.id===parsed.inverter)?.kw===8?'eight-kw-itemized' as const:'six-kw-itemized' as const):'v2.1.7' as const,...(isItemizedHybrid(catalog,parsed.inverter)?{itemized:trustedRows}:{}),commercial:commercialTerms(commercialSettings)};
  const calculation=calculateProject(catalog,input);
  if(manualAgentFlow&&calculation.missing.length)throw new Error('Some required component prices are not available. Contact an administrator.');
  let solarEstimate:Record<string,number>|undefined;
  if(plannerFlow&&!manualAgentFlow){
   const profileSchema=z.object({bill:z.coerce.number().min(1).max(1000000),rate:z.coerce.number().min(1).max(100),daytime:z.coerce.number().min(0).max(100),shade:z.coerce.number().min(0).max(99),sun:z.coerce.number().min(.1).max(10),performance:z.coerce.number().min(1).max(100)});
   const profile=profileSchema.parse(Object.fromEntries(['bill','rate','daytime','shade','sun','performance'].map(key=>[key,form.get(`solar_${key}`)])));
   const battery=catalog.components.find(c=>c.id===batteryId) as (typeof catalog.components[number]&{nominalKwh?:number;ah?:number;voltage?:number})|undefined;
   const capacity=Number(battery?.nominalKwh??(battery?.ah&&battery?.voltage?battery.ah*battery.voltage/1000:0));
   if(parsed.batteries>0&&!(capacity>0))throw new Error('Battery capacity is required to estimate savings.');
   const result=energyEstimate(profile,parsed.panels,620,parsed.batteries,capacity);
   solarEstimate={...profile,estimatedBill:result.bill,monthlySavings:result.savings,dailyGeneration:result.generation};
  }
  const reference=`PRJ-${new Date().getUTCFullYear()}-${randomUUID().slice(0,8).toUpperCase()}`;
  const snapshot=jsonSafe({version:'2.1.7',input,commercialSettings,calculation,...(solarEstimate?{solarEstimate}:{}),createdAt:new Date().toISOString()});
  const linkedId=plannerFlow?String(form.get('projectId')??''):'';if(linkedId.length>100)throw new Error('Invalid project.');
  const projectId=await db.$transaction(async tx=>{
   if(linkedId){const existing=await tx.project.findUnique({where:{id:linkedId},include:{revisions:{select:{id:true},take:1},customer:true}});if(!existing||existing.source!=='ECOMMERCE'||existing.status!=='DRAFT'||existing.revisions.length||(user.role==='AGENT'&&existing.createdById!==user.id)||!existing.customerId)throw new Error('This request is unavailable or already has a proposal.');await tx.customer.update({where:{id:existing.customerId},data:{name:parsed.customer,email:parsed.email||null}});await tx.project.update({where:{id:existing.id},data:{site:parsed.site,revisions:{create:{number:1,snapshot}}}});await tx.auditLog.create({data:{actorId:user.email,action:'ECOMMERCE_PROPOSAL_PREPARED',target:existing.id,details:{reference:existing.reference}}});return existing.id;}
   const customer=await tx.customer.create({data:{name:parsed.customer,...(parsed.email?{email:parsed.email}:{})}});const project=await tx.project.create({data:{reference,name:parsed.name,site:parsed.site,createdById:user.role==='AGENT'?user.id:null,customerId:customer.id,revisions:{create:{number:1,snapshot}}}});await tx.auditLog.create({data:{actorId:user.email,action:'PROJECT_CREATED',target:project.id,details:{reference}}});return project.id;
  },{isolationLevel:'Serializable'});
  if(plannerFlow)redirect(`/solar-planner/quote/${projectId}`);
  if(form.get('intent')==='quote')redirect(`/projects/${projectId}/approve`);
  redirect('/projects?saved=project');
}

const revisionData=z.object({projectId:z.string().min(1).max(100),baseRevision:z.coerce.number().int().min(1),inverter:z.string().min(1).max(80),batteryId:z.string().max(100).optional(),packageKey:z.enum(['6','8','10','10plus','12','12plus','16','18']).optional(),panels:z.coerce.number().int().min(1).max(1000),rows:z.coerce.number().int().min(1).max(1000),strings:z.coerce.number().int().min(1).max(1000),batteries:z.coerce.number().int().min(0).max(100)});
export async function addRevision(form:FormData) {
  if(!await authenticated())throw new Error('Unauthorized');
  const parsed=revisionData.parse(Object.fromEntries(form));
  let commercialSettings=commercialSchema.parse(Object.fromEntries(form));
  validateWholeCommercialAdjustments(commercialSettings);
  const catalog=await getCatalog();
  requireAvailableCalculatorInverter(catalog,parsed.inverter);
  const batteryId=resolveBattery(catalog,parsed.inverter,parsed.batteryId,parsed.batteries);
  let packageKey=parsed.packageKey??String(catalog.components.find(c=>c.id===parsed.inverter)?.kw??6),matchedPackage:string|undefined,matchCandidate:string|undefined;
  let itemized=isItemizedHybrid(catalog,parsed.inverter)?parseSixKwPayload(form.get('itemized'),catalog):undefined;
  validateWholeMaterialAdjustments(itemized);
  if(itemized&&catalog.packageDefaults?.[packageKey]){
    const request={...parsed,packageKey,batteryId};const result=await resolvePackageMatch(catalog,request,commercialSettings,itemized,true);
    if(result.match){if(result.blocked)matchCandidate=result.match;else{const matched=await matchedPackageDefaults(catalog,request,result.match);matchedPackage=result.match;packageKey=result.match;commercialSettings=matched.settings;itemized=matched.rows;}}
  }
  validateWholeCommercialAdjustments(commercialSettings);validateWholeMaterialAdjustments(itemized);
  const input={packageKey,batteryId,groups:[{componentId:parsed.inverter,quantity:1,batteries:parsed.batteries}],panelId:'panel',panels:parsed.panels,rows:balancedRows(parsed.panels,parsed.rows),strings:parsed.strings,costModel:isItemizedHybrid(catalog,parsed.inverter)?(catalog.components.find(c=>c.id===parsed.inverter)?.kw===10?'ten-kw-itemized' as const:catalog.components.find(c=>c.id===parsed.inverter)?.kw===8?'eight-kw-itemized' as const:'six-kw-itemized' as const):'v2.1.7' as const,...(isItemizedHybrid(catalog,parsed.inverter)?{itemized}:{}),commercial:commercialTerms(commercialSettings)};
  const calculation=calculateProject(catalog,input);
  const snapshot=jsonSafe({version:'2.1.7',input,commercialSettings,calculation,createdAt:new Date().toISOString()});
  await db.$transaction(async tx=>{
    const project=await tx.project.findUniqueOrThrow({where:{id:parsed.projectId},include:{revisions:{orderBy:{number:'desc'},take:1}}});
    if(!['DRAFT','COSTING_APPROVED'].includes(project.status))throw new Error('This project cannot be revised in its current state.');
    if(project.revisions[0]?.number!==parsed.baseRevision)throw new Error('This project changed. Reload before saving a new revision.');
    await tx.costingRevision.create({data:{projectId:project.id,number:parsed.baseRevision+1,snapshot}});
    await tx.project.update({where:{id:project.id},data:{updatedAt:new Date(),status:'DRAFT'}});
    await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PROJECT_REVISION_CREATED',target:project.id,details:{revision:parsed.baseRevision+1}}});
  },{isolationLevel:'Serializable'});
  const notice=matchedPackage?`&matched=${encodeURIComponent(matchedPackage)}`:matchCandidate?`&matchCandidate=${encodeURIComponent(matchCandidate)}`:'';
  redirect(`/projects/${parsed.projectId}?saved=revision${notice}`);
}
