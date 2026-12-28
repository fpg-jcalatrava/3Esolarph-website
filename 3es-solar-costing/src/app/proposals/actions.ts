'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {currentUser} from '../../server/auth';
import {canAccessQuotation} from '../../lib/quotation-access';
import {proposalIsCurrent} from '../../lib/proposal-next-step';
import {db} from '../../server/db';
export async function requestReview(form:FormData){
 const user=await currentUser();if(!user)throw new Error('Unauthorized');
 const p=z.object({id:z.string().min(1).max(100),note:z.string().trim().max(2000)}).parse(Object.fromEntries(form));
 await db.$transaction(async tx=>{
  const quote=await tx.quotation.findUniqueOrThrow({where:{id:p.id},include:{project:{include:{revisions:{orderBy:{number:'desc'},take:1}}},review:true}});
  if(quote.stage!=='INITIAL'||!canAccessQuotation(user,quote))throw new Error('Unauthorized');
  if(!proposalIsCurrent(quote.revisionId,quote.project.revisions[0]?.id))throw new Error('This proposal uses an older revision. Create a proposal for the latest revision before requesting review.');
  if(quote.review?.status==='PENDING')throw new Error('A review is already pending.');
  if(quote.review?.status==='APPROVED')throw new Error('This initial proposal has already been reviewed.');
  const review=await tx.proposalReview.upsert({where:{quotationId:p.id},create:{quotationId:p.id,requestedBy:user.email,requestNote:p.note},update:{requestedBy:user.email,requestNote:p.note,status:'PENDING',requestedAt:new Date(),responseNote:'',reviewedBy:null,reviewedAt:null}});
  if(user.role==='AGENT')await tx.adminNotification.create({data:{kind:'PROPOSAL_REVIEW',projectId:quote.project.id,reviewId:review.id}});
  await tx.auditLog.create({data:{actorId:user.email,action:'PROPOSAL_REVIEW_REQUESTED',target:p.id,details:{note:p.note}}});
 },{isolationLevel:'Serializable'});
 revalidatePath('/proposals');revalidatePath('/reviews');redirect(`/quotations/${p.id}?source=planner&review=requested`);
}
