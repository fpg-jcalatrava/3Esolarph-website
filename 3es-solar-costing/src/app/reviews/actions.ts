'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
export async function decideReview(form:FormData){
 const user=await currentUser();if(user?.role!=='ADMIN')throw new Error('Unauthorized');
 const p=z.object({id:z.string().min(1).max(100),decision:z.enum(['APPROVED','CHANGES_REQUESTED']),note:z.string().trim().max(2000)}).parse(Object.fromEntries(form));
 await db.$transaction(async tx=>{
  const changed=await tx.proposalReview.updateMany({where:{id:p.id,status:'PENDING'},data:{status:p.decision,responseNote:p.note,reviewedBy:user.email,reviewedAt:new Date()}});
  if(changed.count!==1)throw new Error('This review is no longer pending.');
  await tx.auditLog.create({data:{actorId:user.email,action:'PROPOSAL_REVIEW_DECIDED',target:p.id,details:{decision:p.decision,note:p.note}}});
 },{isolationLevel:'Serializable'});
 revalidatePath('/reviews');revalidatePath('/proposals');redirect(`/reviews/${p.id}?saved=1`);
}
