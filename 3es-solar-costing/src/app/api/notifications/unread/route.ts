import {currentUser} from '../../../../server/auth';
import {db} from '../../../../server/db';
export const dynamic='force-dynamic';
export async function GET(){
 const user=await currentUser();if(user?.role!=='ADMIN')return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 const [count,notifications]=await Promise.all([db.adminNotification.count({where:{readAt:null}}),db.adminNotification.findMany({where:{readAt:null},orderBy:[{createdAt:'desc'},{id:'desc'}],take:5,select:{id:true,kind:true,createdAt:true,project:{select:{reference:true,customer:{select:{name:true}}}},review:{select:{quotation:{select:{reference:true}}}}}})]);
 return Response.json({count,notifications:notifications.map(n=>({id:n.id,kind:n.kind,createdAt:n.createdAt.toISOString(),customer:n.project?.customer?.name??'Customer',reference:n.kind==='PROPOSAL_REVIEW'?n.review?.quotation.reference??'':n.project?.reference??''}))},{headers:{'Cache-Control':'no-store'}});
}
