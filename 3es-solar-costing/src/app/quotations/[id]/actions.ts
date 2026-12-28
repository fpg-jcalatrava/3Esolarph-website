'use server';
import {canAccessQuotation} from '../../../lib/quotation-access';
import {proposalIsCurrent} from '../../../lib/proposal-next-step';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {currentUser} from '../../../server/auth';
import {db} from '../../../server/db';
import {renderProposal} from '../../../server/proposal-pdf';
const run=promisify(execFile);
const fields=z.object({id:z.string().min(1).max(100),source:z.enum(['planner']).optional(),to:z.string().trim().email().max(254),subject:z.string().trim().min(1).max(150).refine(v=>!/[\r\n]/.test(v)),body:z.string().trim().min(1).max(10000)});
export async function sendQuotation(form:FormData){
 const user=await currentUser();if(!user)throw new Error('Unauthorized');
 const parsed=fields.safeParse(Object.fromEntries(form));if(!parsed.success)throw new Error('Check the recipient, subject and message.');const p=parsed.data;
 const source=p.source==='planner'?'&source=planner':'';
 const quote=await db.quotation.findUniqueOrThrow({where:{id:p.id},include:{project:{include:{revisions:{orderBy:{number:'desc'},take:1}}}}});
 if(!canAccessQuotation(user,quote))throw new Error('Unauthorized');
 if(!proposalIsCurrent(quote.revisionId,quote.project.revisions[0]?.id))redirect(`/quotations/${p.id}?send=stale${source}`);
 const agent=quote.project.createdById?await db.appUser.findUnique({where:{id:quote.project.createdById},select:{email:true,role:true}}):null;const agentEmail=agent?.role==='AGENT'?agent.email:undefined;
 if(!process.env.SMTP_HOST)redirect(`/quotations/${p.id}?send=unconfigured${source}`);
 const dir=await mkdtemp(path.join(tmpdir(),'3es-mail-'));let sent=false;let clientAccepted=false;let bccAccepted=false;let ccAccepted=false;
 try{
  const pdf=await renderProposal(quote.document);const input=path.join(dir,'email.json'),attachment=path.join(dir,'quote.pdf');
  await writeFile(input,JSON.stringify({to:p.to,bcc:'admin@3esolarph.com',cc:agentEmail,subject:p.subject,body:p.body,filename:`${quote.reference}.pdf`}),{mode:0o600});await writeFile(attachment,pdf,{mode:0o600});
  const result=await run(process.env.PROPOSAL_PYTHON||'python3',[path.join(process.cwd(),'scripts/send-quotation.py'),input,attachment],{timeout:60000,maxBuffer:1024*1024});sent=true;try{const status=JSON.parse(result.stdout);clientAccepted=status.clientAccepted===true;bccAccepted=status.bccAccepted===true;ccAccepted=status.ccAccepted===true}catch{console.error('SMTP response could not be interpreted.')}
 }catch{console.error('Quotation email failed. Check SMTP and PDF configuration.')}finally{await rm(dir,{recursive:true,force:true})}
 if(!sent)redirect(`/quotations/${p.id}?send=failed${source}`);
 try{await db.auditLog.create({data:{actorId:user.email,action:clientAccepted?'QUOTATION_EMAIL_SENT':'QUOTATION_EMAIL_PARTIAL',target:p.id,details:{recipient:p.to,reference:quote.reference,clientAccepted,bccAccepted,ccAccepted,...(agentEmail?{cc:agentEmail}:{})}}})}catch{console.error('Quotation sent, but audit logging failed.')}
 redirect(`/quotations/${p.id}?send=${clientAccepted&&bccAccepted&&ccAccepted?'sent':'partial'}${source}`);
}
