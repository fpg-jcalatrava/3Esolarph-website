'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
export async function openNotification(form:FormData){
 const user=await currentUser();if(user?.role!=='ADMIN')throw new Error('Unauthorized');
 const {id}=z.object({id:z.string().min(1).max(150)}).parse(Object.fromEntries(form));
 const notification=await db.adminNotification.findUnique({where:{id}});if(!notification)redirect('/notifications');
 await db.adminNotification.updateMany({where:{id,readAt:null},data:{readAt:new Date()}});revalidatePath('/notifications');
 if(notification.kind==='PROPOSAL_REVIEW'&&notification.reviewId)redirect(`/reviews/${encodeURIComponent(notification.reviewId)}`);
 if(notification.kind==='ECOMMERCE_REQUEST'&&notification.projectId)redirect(`/projects/${encodeURIComponent(notification.projectId)}`);
 redirect('/notifications');
}
export async function markAllNotificationsRead(){const user=await currentUser();if(user?.role!=='ADMIN')throw new Error('Unauthorized');await db.adminNotification.updateMany({where:{readAt:null},data:{readAt:new Date()}});revalidatePath('/notifications');}
