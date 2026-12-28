'use server';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {currentUser} from '../../../../server/auth';
import {db} from '../../../../server/db';
import {validateInverterStrings} from '../../../../lib/inverter-strings';
import {approvalBlockers,requiresAlternativeBatteryApproval} from '../../../../lib/approval';
import {agentProposalValues} from '../../../../lib/proposal-review-values';
import {jsonSafe} from '../../../../server/catalog';

const input=z.object({source:z.enum(['planner']).optional(),assessed:z.string().optional(),inspected:z.string().optional(),projectId:z.string().min(1),revision:z.coerce.number().int().min(1),inverterModel:z.string().trim().min(1).max(80),batteryModel:z.string().trim().max(80),batteryBrand:z.string().trim().max(80),alternativeApproval:z.string().optional(),batteryAh:z.coerce.number().min(0).max(10000),batteryVoltage:z.coerce.number().min(0).max(2000),payment:z.coerce.number().int().min(0).max(100),inverterWarranty:z.enum(['2 years','5 years','10 years','15 years']),batteryWarranty:z.enum(['','2 years','5 years','10 years','15 years']),panelWarranty:z.enum(['2 years','5 years','10 years','15 years']),workmanshipWarranty:z.enum(['2 years','5 years','10 years','15 years']),taxNote:z.string().trim().min(1).max(200),technical:z.literal('on'),commercial:z.literal('on')});
type Snapshot={solarEstimate?:{bill:number;rate:number;daytime:number;shade:number;sun:number;performance:number;estimatedBill:number;monthlySavings:number;dailyGeneration:number};input:{batteryId?:string;groups:{componentId:string;quantity:number;batteries:number}[];panels:number;strings:number|null};calculation:{lines?:{key?:string;id?:string;category?:string;name?:string}[];missing:unknown[];financials:{total:string}}};
export async function approveCosting(form:FormData){
 const user=await currentUser();if(!user)throw new Error('Unauthorized');
 const header=z.object({source:z.enum(['planner']).optional(),projectId:z.string().min(1).max(100),revision:z.coerce.number().int().min(1)}).parse(Object.fromEntries(form));if(user.role==='AGENT'&&header.source!=='planner')throw new Error('Unauthorized');
 const project=await db.project.findUniqueOrThrow({where:{id:header.projectId},include:{customer:true,revisions:{orderBy:{number:'desc'},take:1}}});const revision=project.revisions[0];
 if(user.role==='AGENT'&&project.createdById!==user.id)throw new Error('Unauthorized');
 if(!revision||revision.number!==header.revision||revision.state!=='DRAFT'||project.status!=='DRAFT')throw new Error('Project changed or is not a draft. Reload and review it.');
 if(!project.customer?.name||!project.site?.trim())throw new Error('Customer and installation site are required.');
 const snapshot=revision.snapshot as unknown as Snapshot;
 if(snapshot.input.groups.length!==1||snapshot.input.groups[0].quantity!==1)throw new Error('Only a single-inverter configuration is supported by the proposal template.');
 const group=snapshot.input.groups[0];const inverter=await db.component.findUnique({where:{id:group.componentId}}).then(c=>c?.details as ({kw?:number;brand?:string;type?:string}&import('../../../../lib/inverter-strings').InverterStringComponent)|undefined);validateInverterStrings(group.componentId,snapshot.input.strings,inverter);if(!inverter||!('kw' in inverter)||!inverter.kw||!('brand' in inverter)||!inverter.brand)throw new Error('Inverter specifications unavailable.');
 const batteryCount=group.batteries;
 const battery=user.role==='AGENT'&&snapshot.input.batteryId?await db.component.findUnique({where:{id:snapshot.input.batteryId}}):null;
 const submitted=Object.fromEntries(form);const p=input.parse(user.role==='AGENT'?{...submitted,...agentProposalValues(snapshot.calculation.lines,inverter.brand,battery,batteryCount)}:submitted);
 if(p.source!=='planner'&&(p.assessed!=='on'||p.inspected!=='on'))throw new Error('Confirm the customer assessment and site inspection before the final proposal.');
 if(user.role!=='AGENT' && batteryCount && requiresAlternativeBatteryApproval(inverter.brand,p.batteryBrand) && p.alternativeApproval!=='on')throw new Error('Alternative battery brands require explicit approval.');
 const blockers=approvalBlockers({missingPrices:snapshot.calculation.missing.length,hybrid:'type' in inverter&&inverter.type==='Hybrid',verifiedStrings:snapshot.input.strings,batteryCount,batteryDetailsComplete:!!p.batteryModel&&!!p.batteryBrand&&p.batteryAh>0&&p.batteryVoltage>0&&!!p.batteryWarranty,technicalReviewConfirmed:p.technical==='on',commercialReviewConfirmed:p.commercial==='on',paymentPercentages:[p.payment,100-p.payment]});
 if(blockers.length)throw new Error(blockers.join(' '));
 const cents=BigInt(snapshot.calculation.financials.total);if(cents<=0n||cents>100000000000n)throw new Error('Invalid selling price.');
 const reference=`QT-${new Date().getUTCFullYear()}-${randomUUID().slice(0,8).toUpperCase()}`;
 const document=jsonSafe({confirmed:true,stage:p.source==='planner'?'INITIAL':'FINAL',...(snapshot.solarEstimate?{solar_estimate:snapshot.solarEstimate}:{}),same_brand:batteryCount>0&&inverter.brand.toLowerCase()===p.batteryBrand.toLowerCase(),customer:project.customer.name,site:project.site,inverters:[{brand:inverter.brand,model:p.inverterModel,quantity:group.quantity,kw:inverter.kw}],panel_count:snapshot.input.panels,panel_watts:620,battery_count:batteryCount,...(batteryCount?{battery_model:`${p.batteryBrand} ${p.batteryModel}`,battery_ah:p.batteryAh,battery_voltage:p.batteryVoltage}:{}),system_type:('type' in inverter&&inverter.type==='Hybrid')?'Hybrid':'Grid-tied',selling_price:Number(cents)/100,payment_percent:p.payment,warranties:{Inverter:p.inverterWarranty,...(batteryCount?{Battery:p.batteryWarranty}:{}),Panels:p.panelWarranty,Workmanship:p.workmanshipWarranty},tax_note:p.taxNote});
 const quote=await db.$transaction(async tx=>{const current=await tx.project.findUniqueOrThrow({where:{id:p.projectId},include:{revisions:{orderBy:{number:'desc'},take:1}}});if(current.status!=='DRAFT'||current.revisions[0]?.id!==revision.id||current.revisions[0].state!=='DRAFT')throw new Error('Project changed; reload and review.');if(user.role==='AGENT'&&current.createdById!==user.id)throw new Error('Unauthorized');const initial=p.source==='planner';const created=await tx.quotation.create({data:{reference,projectId:p.projectId,revisionId:revision.id,document,stage:initial?'INITIAL':'FINAL',approvedBy:user.email}});if(!initial){await tx.costingRevision.update({where:{id:revision.id},data:{state:'APPROVED'}});await tx.project.update({where:{id:p.projectId},data:{status:'COSTING_APPROVED'}})}await tx.auditLog.create({data:{actorId:user.email,action:initial?'INITIAL_PROPOSAL_CREATED':'COSTING_APPROVED',target:p.projectId,details:{reference,revision:p.revision}}});return created},{isolationLevel:'Serializable'});
 redirect(`/quotations/${quote.id}${p.source==='planner'?'?source=planner':''}`);
}
