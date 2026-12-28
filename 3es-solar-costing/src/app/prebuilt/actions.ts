'use server';
import {Prisma} from '@prisma/client';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {authenticated} from '../../server/auth';
import {db} from '../../server/db';
import {prebuiltSchema} from '../../lib/prebuilt-package';
import {commercialTerms} from '../../lib/commercial-input';
import {inverterStringLimit} from '../../lib/inverter-strings';

export async function savePrebuilt(input:unknown){
 if(!await authenticated())throw new Error('Unauthorized');
 const envelope=z.object({id:z.string().regex(/^prebuilt_[0-9a-f-]{36}$/).optional(),package:prebuiltSchema}).parse(input);
 const value=envelope.package;commercialTerms(value.commercial);const id=envelope.id??`prebuilt_${crypto.randomUUID()}`;
 await db.$transaction(async tx=>{
  const existing=await tx.packageTemplate.findUnique({where:{id}});const previous=existing?.data as {version?:unknown}|undefined;
  if((existing?previous?.version:0)!==value.version)throw new Error('Package changed in another session. Reload before saving.');
  const ids=[value.inverterId,...value.lines.map(line=>line.componentId)];const components=await tx.component.findMany({where:{id:{in:ids}},select:{id:true,category:true,details:true}});
  if(components.length!==ids.length||components.find(c=>c.id===value.inverterId)?.category!=='Inverters')throw new Error('Choose an available inverter and valid master components.');
  const equipment=value.lines.filter(line=>['Batteries','Solar_Panels'].includes(components.find(c=>c.id===line.componentId)?.category??''));
  if(equipment.some(line=>!/^\d{1,4}$/.test(line.quantity)||Number(line.quantity)<1||Number(line.quantity)>1000))throw new Error('Panel and battery quantities must be whole numbers between 1 and 1,000.');
  if(equipment.length){if(!value.equipmentReference||!await tx.packageTemplate.findUnique({where:{id:`itemized_${value.equipmentReference}kw`}}))throw new Error('Choose an available package configuration for equipment materials.');const panels=equipment.filter(line=>components.find(c=>c.id===line.componentId)?.category==='Solar_Panels').reduce((total,line)=>total+Number(line.quantity),0);if(panels&&value.panelRows&&value.panelRows>panels)throw new Error('Panel rows must not exceed the panel quantity.');const inverter=components.find(c=>c.id===value.inverterId);const limit=inverterStringLimit(value.inverterId,inverter?.details as import('../../lib/inverter-strings').InverterStringComponent|undefined);if(panels&&!limit)throw new Error('Configure the inverter PV string limit in Master Pricing.');if(panels&&value.pvStrings&&(value.pvStrings>panels||value.pvStrings>limit!.max))throw new Error('PV strings exceed the panel count or inverter limit.');}
  const next={...value,version:value.version+1};
  await tx.packageTemplate.upsert({where:{id},create:{id,data:next as Prisma.InputJsonValue},update:{data:next as Prisma.InputJsonValue}});
  await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'PREBUILT_PACKAGE_SAVED',target:id,details:{version:next.version,name:next.name}}});
 },{isolationLevel:'Serializable'});
 revalidatePath('/prebuilt');return {id,version:value.version+1};
}
