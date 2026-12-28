'use server';
import {z} from 'zod';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
import {getPackageSummaries} from '../../server/package-summaries';
import {renderPackageSheet} from '../../server/package-sheet';
import {sendSheetEmail} from '../../server/package-sheet-email';
export type SendSheetState={kind:'idle'|'success'|'error'|'partial';message:string};
const fields=z.object({to:z.string().trim().email().max(254),subject:z.string().trim().min(1).max(150).refine(v=>!/[\r\n]/.test(v)),body:z.string().trim().min(1).max(10000),format:z.enum(['summary','full']),packages:z.array(z.string().min(1).max(20)).min(1).max(8).refine(v=>new Set(v).size===v.length)});
export async function sendPackageSheet(_previous:SendSheetState,form:FormData):Promise<SendSheetState>{
 const user=await currentUser();if(!user)return {kind:'error',message:'Your session has expired. Please sign in again.'};
 const parsed=fields.safeParse({...Object.fromEntries(form),packages:form.getAll('package')});if(!parsed.success)return {kind:'error',message:'Select at least one package and enter a valid client email, subject and message.'};
 if(!process.env.SMTP_HOST)return {kind:'error',message:'Email is not configured. Ask an administrator to check the SMTP settings.'};
 const p=parsed.data;let selected:Awaited<ReturnType<typeof getPackageSummaries>>;
 try{const available=await getPackageSummaries();const found=p.packages.map(key=>available.find(item=>item.key===key));if(found.some(item=>!item||item.priceCentavos===null))return {kind:'error',message:'A selected package is unavailable or has pending pricing. Refresh the page and try again.'};selected=found as typeof available}catch{return {kind:'error',message:'Package information could not be loaded. Please try again.'}}
 let pdf:Buffer;try{pdf=await renderPackageSheet(selected.map(item=>({...item,priceCentavos:item.priceCentavos!.toString()})),p.format)}catch{return {kind:'error',message:'The package sheet could not be generated. Please try again.'}}
 const filename=p.format==='full'?'3Es-Solar-Full-Package-Sheet.pdf':'3Es-Solar-Package-Summary.pdf';
 let result:Awaited<ReturnType<typeof sendSheetEmail>>;try{result=await sendSheetEmail({to:p.to,subject:p.subject,body:p.body,filename,...(user.role==='AGENT'?{cc:user.email}:{})},pdf)}catch{console.error('Package sheet email could not be confirmed.');return {kind:'error',message:'The email could not be confirmed. Check Brevo delivery activity before retrying; the client may already have received it.'}}
 try{await db.auditLog.create({data:{actorId:user.email,action:result.clientAccepted?'PACKAGE_SHEET_EMAIL_SENT':'PACKAGE_SHEET_EMAIL_PARTIAL',target:'package-sheet',details:{recipient:p.to,packages:p.packages,format:p.format,...result,...(user.role==='AGENT'?{cc:user.email}:{})}}})}catch{console.error('Package sheet email accepted, but audit logging failed.')}
 if(!result.clientAccepted||!result.bccAccepted||!result.ccAccepted)return {kind:'partial',message:'The mail server did not accept every recipient. Check client and copy delivery in Brevo before retrying; someone may already have received it.'};
 return {kind:'success',message:''};
}
