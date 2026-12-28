'use server';
import {Prisma} from '@prisma/client';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {authenticated} from '../../server/auth';
import {db} from '../../server/db';
import {commercialSchema,commercialTerms} from '../../lib/commercial-input';
export async function updateCommercialDefaults(form:FormData){
 if(!await authenticated())throw new Error('Unauthorized');
 const entries=Object.fromEntries(form);
 const size=z.enum(['6','8','10','10plus','12','12plus','16','18']).catch('6').parse(entries.size);
 const packageId=size==='10plus'?1010:size==='12plus'?1012:Number(size);
 const version=z.coerce.number().int().min(0).max(2147483646).parse(entries.version);
 const settings=commercialSchema.parse(entries);
 commercialTerms(settings);
 let stale=false;
 try{
  await db.$transaction(async tx=>{
   const current=await tx.commercialDefaults.findUnique({where:{id:packageId}});
   if((current?.version??0)!==version)throw new Error('STALE_COMMERCIAL_DEFAULTS');
   if(current){const changed=await tx.commercialDefaults.updateMany({where:{id:packageId,version},data:{settings,version:{increment:1}}});if(changed.count!==1)throw new Error('STALE_COMMERCIAL_DEFAULTS');}
   else await tx.commercialDefaults.create({data:{id:packageId,version:1,settings}});
   await tx.auditLog.create({data:{actorId:process.env.ADMIN_EMAIL??'local-admin',action:'COMMERCIAL_DEFAULTS_UPDATED',target:`commercial-defaults-${size}kw`,details:{previous:current?.settings??null,settings}}});
  },{isolationLevel:'Serializable'});
 }catch(error){
  if((error instanceof Error&&error.message==='STALE_COMMERCIAL_DEFAULTS')||(error instanceof Prisma.PrismaClientKnownRequestError&&(error.code==='P2002'||error.code==='P2034')))stale=true;
  else throw error;
 }
 if(stale)redirect(`/itemized?size=${size}&error=stale#commercial-defaults`);
 revalidatePath('/');revalidatePath('/itemized');
 redirect(`/itemized?size=${size}&saved=1#commercial-defaults`);
}
