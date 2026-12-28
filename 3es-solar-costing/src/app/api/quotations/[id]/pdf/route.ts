import {canAccessQuotation} from '../../../../../lib/quotation-access';
import {currentUser} from '../../../../../server/auth';
import {db} from '../../../../../server/db';
import {renderProposal} from '../../../../../server/proposal-pdf';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const user=await currentUser();if(!user)return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 const {id}=await params;const quote=await db.quotation.findUnique({where:{id},include:{project:true}});if(!quote||!canAccessQuotation(user,quote))return new Response('Not found',{status:404});
 try{const pdf=await renderProposal(quote.document);return new Response(new Uint8Array(pdf),{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${quote.reference}.pdf"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}catch(error){console.error('Proposal generation failed',error);return new Response('Proposal could not be generated. Check the configured Python environment and proposal details.',{status:500,headers:{'Cache-Control':'no-store'}})}
}
