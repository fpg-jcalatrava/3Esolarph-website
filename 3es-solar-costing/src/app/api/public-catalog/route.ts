import {timingSafeEqual} from 'node:crypto';
import {getPublishedCatalog} from '../../../server/public-catalog';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request){
 const token=process.env.PUBLIC_CATALOG_TOKEN;const provided=request.headers.get('authorization')??'';const expected=`Bearer ${token??''}`;const a=Buffer.from(provided),b=Buffer.from(expected);
 if(!token||token.length<32||a.length!==b.length||!timingSafeEqual(a,b))return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 try{const catalog=await getPublishedCatalog();return catalog?Response.json(catalog,{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}}):new Response('No published catalog',{status:404,headers:{'Cache-Control':'no-store'}})}catch{console.error('Published catalog unavailable');return new Response('Catalog unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
}
