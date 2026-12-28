import 'server-only';
import db from './db';
type Pending={reference:string;payload_json:string};
/** Idempotent private delivery; failed requests remain in the persistent outbox. */
export async function deliverPendingInquiries(limit=5){
 const endpoint=process.env.PUBLIC_INQUIRY_URL,token=process.env.PUBLIC_INQUIRY_TOKEN;if(!endpoint||!token||token.length<32)return {configured:false,delivered:0,pending:Number((db.prepare("SELECT count(*) AS n FROM inquiry_outbox WHERE state='pending'").get() as {n:number}).n)};
 const rows=db.prepare("SELECT reference,payload_json FROM inquiry_outbox WHERE state='pending' ORDER BY created_at LIMIT ?").all(Math.max(1,Math.min(limit,20))) as Pending[];let delivered=0;
 for(const row of rows){try{const url=new URL(endpoint);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Invalid endpoint');const response=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:row.payload_json,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3000)});if(response.ok&&(await response.json() as {accepted?:boolean}).accepted===true){db.prepare("UPDATE inquiry_outbox SET state='delivered',payload_json='{}',delivered_at=CURRENT_TIMESTAMP,attempts=attempts+1 WHERE reference=? AND state='pending'").run(row.reference);delivered++}else db.prepare('UPDATE inquiry_outbox SET attempts=attempts+1 WHERE reference=? AND state=\'pending\'').run(row.reference)}catch{db.prepare('UPDATE inquiry_outbox SET attempts=attempts+1 WHERE reference=? AND state=\'pending\'').run(row.reference)}}
 return {configured:true,delivered,pending:Number((db.prepare("SELECT count(*) AS n FROM inquiry_outbox WHERE state='pending'").get() as {n:number}).n)};
}
