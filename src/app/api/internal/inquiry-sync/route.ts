import {timingSafeEqual} from 'node:crypto';
import {deliverPendingInquiries} from '@/lib/inquiry-delivery';
export const dynamic='force-dynamic';
export async function POST(request:Request){const token=process.env.PUBLIC_INQUIRY_RETRY_TOKEN,header=request.headers.get('authorization')??'',a=Buffer.from(header),b=Buffer.from(`Bearer ${token??''}`);if(!token||token.length<32||a.length!==b.length||!timingSafeEqual(a,b))return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});try{return Response.json(await deliverPendingInquiries(20),{headers:{'Cache-Control':'no-store'}})}catch{return new Response('Sync unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}}
