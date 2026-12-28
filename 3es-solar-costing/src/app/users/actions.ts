'use server';
import bcrypt from 'bcryptjs';
import {Prisma} from '@prisma/client';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
import {temporaryPassword,emailAgentCredentials} from '../../server/agent-credentials';
const userInput=z.object({email:z.string().trim().email().max(254).transform(v=>v.toLowerCase())});
export async function createAgent(form:FormData){
 const admin=await currentUser();if(admin?.role!=='ADMIN')throw new Error('Unauthorized');
 const parsed=userInput.safeParse(Object.fromEntries(form));if(!parsed.success)redirect('/users?error=invalid');
 const {email}=parsed.data;if(email===process.env.ADMIN_EMAIL?.trim().toLowerCase())redirect('/users?error=duplicate');
 if(!process.env.SMTP_HOST)redirect('/users?error=unconfigured');
 const password=temporaryPassword(),passwordHash=await bcrypt.hash(password,12);let id:string;
 try{id=await db.$transaction(async tx=>{const user=await tx.appUser.create({data:{email,passwordHash,role:'AGENT',active:false,mustChangePassword:true}});await tx.auditLog.create({data:{actorId:admin.email,action:'AGENT_USER_CREATED',target:user.id,details:{email,active:false}}});return user.id})}
 catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002')redirect('/users?error=duplicate');throw error}
 try{await emailAgentCredentials(email,password)}catch{revalidatePath('/users');redirect('/users?error=create_email')}
 await db.$transaction(async tx=>{await tx.appUser.update({where:{id},data:{active:true}});await tx.auditLog.create({data:{actorId:admin.email,action:'AGENT_CREDENTIAL_EMAIL_ACCEPTED',target:id,details:{email}}})});
 revalidatePath('/users');redirect('/users?saved=created');
}
export async function resetAgentPassword(form:FormData){
 const admin=await currentUser();if(admin?.role!=='ADMIN')throw new Error('Unauthorized');
 const {id}=z.object({id:z.string().min(1).max(100)}).parse(Object.fromEntries(form));if(!process.env.SMTP_HOST)redirect('/users?error=unconfigured');
 const user=await db.appUser.findUnique({where:{id}});if(!user||user.role!=='AGENT')throw new Error('User not found.');
 const password=temporaryPassword(),passwordHash=await bcrypt.hash(password,12);
 try{await emailAgentCredentials(user.email,password)}catch{redirect('/users?error=reset_email')}
 await db.$transaction(async tx=>{
  const changed=await tx.appUser.updateMany({where:{id:user.id,role:'AGENT',sessionVersion:user.sessionVersion},data:{passwordHash,mustChangePassword:true,sessionVersion:{increment:1}}});
  if(changed.count!==1)throw new Error('The account changed while resetting the password.');
  await tx.auditLog.create({data:{actorId:admin.email,action:'AGENT_PASSWORD_RESET',target:id,details:{email:user.email}}});
 });
 revalidatePath('/users');redirect('/users?saved=reset');
}
export async function setAgentStatus(form:FormData){
 const admin=await currentUser();if(admin?.role!=='ADMIN')throw new Error('Unauthorized');
 const p=z.object({id:z.string().min(1).max(100),active:z.enum(['true','false'])}).parse(Object.fromEntries(form));const active=p.active==='true';
 await db.$transaction(async tx=>{const result=await tx.appUser.updateMany({where:{id:p.id,role:'AGENT'},data:{active}});if(result.count!==1)throw new Error('User not found.');await tx.auditLog.create({data:{actorId:admin.email,action:active?'AGENT_USER_ENABLED':'AGENT_USER_DISABLED',target:p.id,details:{active}}})});
 revalidatePath('/users');redirect('/users?saved=status');
}
