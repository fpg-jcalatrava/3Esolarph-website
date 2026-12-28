import {createHash,timingSafeEqual} from 'node:crypto';
import {Prisma} from '@prisma/client';
import {db} from '../../../server/db';
import {websiteInquirySchema} from '../../../lib/website-inquiry';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(request:Request){
 const token=process.env.PUBLIC_INQUIRY_TOKEN,provided=request.headers.get('authorization')??'',expected=`Bearer ${token??''}`,a=Buffer.from(provided),b=Buffer.from(expected);
 if(!token||token.length<32||a.length!==b.length||!timingSafeEqual(a,b))return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 try{
  if(Number(request.headers.get('content-length')??0)>16384)return new Response('Request too large',{status:413});
  const reader=request.body?.getReader();if(!reader)return new Response('Invalid inquiry',{status:400});const chunks:Uint8Array[]=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return new Response('Request too large',{status:413})}chunks.push(value)}
  let raw:unknown;try{raw=JSON.parse(Buffer.concat(chunks.map(chunk=>Buffer.from(chunk))).toString('utf8'))}catch{return new Response('Invalid inquiry',{status:400})}
  const parsed=websiteInquirySchema.safeParse(raw);if(!parsed.success)return new Response('Invalid inquiry',{status:400});
  const payload=parsed.data,digest=createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  try{await db.$transaction(async tx=>{
   await tx.websiteInquiry.create({data:{reference:payload.reference,payload,payloadDigest:digest}});
   const owner=await tx.appUser.upsert({where:{email:'sales@3esolarph.com'},update:{},create:{email:'sales@3esolarph.com',role:'AGENT',active:false,passwordHash:'!disabled-until-password-reset!'}});
   const customer=await tx.customer.create({data:{name:payload.name,email:payload.email,phone:payload.phone}});
   const project=await tx.project.create({data:{reference:`PRJ-WEB-${payload.reference.slice(4)}`,name:payload.package?`${payload.package.name} inquiry`:'Website solar inquiry',site:`${payload.address}, ${payload.city}, ${payload.province}`,customerId:customer.id,createdById:owner.id,source:'ECOMMERCE',websiteInquiryReference:payload.reference}});
   await tx.adminNotification.create({data:{kind:'ECOMMERCE_REQUEST',projectId:project.id}});
   await tx.auditLog.create({data:{actorId:'public-website',action:'WEBSITE_INQUIRY_RECEIVED',target:project.id,details:{reference:payload.reference,source:'ECOMMERCE'}}});
  })}catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002'){const existing=await db.websiteInquiry.findUnique({where:{reference:payload.reference},select:{payloadDigest:true}});return existing?.payloadDigest===digest?Response.json({accepted:true},{headers:{'Cache-Control':'no-store'}}):new Response('Reference conflict',{status:409})}throw error}
  return Response.json({accepted:true},{status:201,headers:{'Cache-Control':'no-store'}});
 }catch{console.error('Website inquiry could not be processed');return new Response('Inquiry unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
}
