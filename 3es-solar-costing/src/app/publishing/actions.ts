'use server';
import {randomUUID} from 'node:crypto';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
import {getPublicOfferPreview} from '../../server/public-catalog';
import {publicCatalogSchema} from '../../lib/public-catalog';
export async function publishCatalog(form:FormData){
 const user=await currentUser();if(user?.role!=='ADMIN')throw new Error('Unauthorized');
 const input=z.object({hash:z.string().regex(/^[a-f0-9]{64}$/),revision:z.union([z.literal(''),z.string().uuid()]),keys:z.array(z.string()).max(8).refine(a=>a.length===new Set(a).size)}).parse({hash:form.get('hash'),revision:form.get('revision'),keys:form.getAll('package')});
 const preview=await getPublicOfferPreview();if(preview.hash!==input.hash)redirect('/publishing?error=changed');
 const selected=input.keys.map(key=>preview.offers.find(p=>p.key===key));if(selected.some(p=>!p))redirect('/publishing?error=invalid');
 const catalog=publicCatalogSchema.parse({schemaVersion:1,revision:randomUUID(),publishedAt:new Date().toISOString(),packages:selected});
 let stale=false;
 try{await db.$transaction(async tx=>{const current=await tx.packageTemplate.findUnique({where:{id:'public_catalog_current'}});const previous=current?.data as {revision?:string}|undefined;if((previous?.revision??'')!==input.revision)throw new Error('STALE_PUBLICATION');await tx.packageTemplate.upsert({where:{id:'public_catalog_current'},create:{id:'public_catalog_current',data:catalog},update:{data:catalog}});await tx.auditLog.create({data:{actorId:user.email,action:'PUBLIC_CATALOG_PUBLISHED',target:'public_catalog_current',details:{previous:(current?.data??null) as Prisma.InputJsonValue | null,catalog}}})},{isolationLevel:'Serializable'})}catch(error){if(error instanceof Error&&error.message==='STALE_PUBLICATION'||error instanceof Prisma.PrismaClientKnownRequestError&&['P2002','P2034'].includes(error.code))stale=true;else throw error}
 if(stale)redirect('/publishing?error=changed');revalidatePath('/publishing');redirect('/publishing?saved=published');
}
export async function restoreCatalog(form:FormData){
 const user=await currentUser();if(user?.role!=='ADMIN')throw new Error('Unauthorized');
 const input=z.object({auditId:z.string().min(1).max(100),revision:z.union([z.literal(''),z.string().uuid()])}).parse(Object.fromEntries(form));
 const previous=await db.auditLog.findFirst({where:{id:input.auditId,action:'PUBLIC_CATALOG_PUBLISHED',target:'public_catalog_current'}});const parsed=publicCatalogSchema.safeParse((previous?.details as {catalog?:unknown}|null)?.catalog);if(!parsed.success)redirect('/publishing?error=invalid');
 const restored={...parsed.data,revision:randomUUID(),publishedAt:new Date().toISOString()};let stale=false;
 try{await db.$transaction(async tx=>{const current=await tx.packageTemplate.findUnique({where:{id:'public_catalog_current'}});const revision=(current?.data as {revision?:string}|undefined)?.revision??'';if(revision!==input.revision)throw new Error('STALE_PUBLICATION');await tx.packageTemplate.upsert({where:{id:'public_catalog_current'},create:{id:'public_catalog_current',data:restored},update:{data:restored}});await tx.auditLog.create({data:{actorId:user.email,action:'PUBLIC_CATALOG_PUBLISHED',target:'public_catalog_current',details:{previous:(current?.data??null) as Prisma.InputJsonValue | null,catalog:restored,restoredFrom:input.auditId}}})},{isolationLevel:'Serializable'})}catch(error){if(error instanceof Error&&error.message==='STALE_PUBLICATION'||error instanceof Prisma.PrismaClientKnownRequestError&&['P2002','P2034'].includes(error.code))stale=true;else throw error}
 if(stale)redirect('/publishing?error=changed');revalidatePath('/publishing');redirect('/publishing?saved=restored');
}
