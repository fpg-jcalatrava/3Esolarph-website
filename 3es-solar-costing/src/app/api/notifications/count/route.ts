import {currentUser} from '../../../../server/auth';
import {db} from '../../../../server/db';
export const dynamic='force-dynamic';
export async function GET(){const user=await currentUser();if(user?.role!=='ADMIN')return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});const count=await db.adminNotification.count({where:{readAt:null}});return Response.json({count},{headers:{'Cache-Control':'no-store'}})}
