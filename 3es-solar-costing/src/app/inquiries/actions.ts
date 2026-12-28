'use server';
import {z} from 'zod';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
export async function updateInquiry(form:FormData){const user=await currentUser();if(!user)throw new Error('Unauthorized');const data=z.object({reference:z.string().regex(/^3ES-[A-F0-9]{10}$/),status:z.enum(['NEW','IN_PROGRESS','CLOSED'])}).parse(Object.fromEntries(form));await db.$transaction(async tx=>{await tx.websiteInquiry.update({where:{reference:data.reference},data:{status:data.status}});await tx.auditLog.create({data:{actorId:user.email,action:'WEBSITE_INQUIRY_STATUS_UPDATED',target:data.reference,details:{status:data.status}}})});revalidatePath('/inquiries')}

export async function syncWebsiteInquiries(){const user=await currentUser();if(user?.role!=='ADMIN')throw new Error('Unauthorized');const url=process.env.WEBSITE_INQUIRY_SYNC_URL,token=process.env.WEBSITE_INQUIRY_SYNC_TOKEN;if(!url||!token||token.length<32)redirect('/inquiries?sync=unconfigured');let status='failed';try{const target=new URL(url);if(!['http:','https:'].includes(target.protocol)||target.username||target.password)throw new Error('Invalid endpoint');const response=await fetch(target,{method:'POST',headers:{Authorization:`Bearer ${token}`},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(65000)});if(response.ok){const body=await response.json() as {configured?:boolean;delivered?:number;pending?:number};status=body.configured?`done&delivered=${Number(body.delivered)||0}&pending=${Number(body.pending)||0}`:'unconfigured'}}catch{status='failed'}revalidatePath('/inquiries');redirect(`/inquiries?sync=${status}`)}
