import 'server-only';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import path from 'node:path';
export function temporaryPassword(){return randomBytes(18).toString('base64url')}
/** Credentials are passed over stdin and never written to the filesystem or application logs. */
export async function emailAgentCredentials(email:string,password:string):Promise<void>{
 if(!process.env.SMTP_HOST)throw new Error('SMTP not configured');
 await new Promise<void>((resolve,reject)=>{
  const child=spawn(process.env.PROPOSAL_PYTHON||'python3',[path.join(process.cwd(),'scripts/send-user-credentials.py')],{stdio:['pipe','ignore','ignore']});
  const timer=setTimeout(()=>{child.kill();reject(new Error('SMTP timed out'))},60000);
  child.on('error',()=>{clearTimeout(timer);reject(new Error('Credential email failed'))});
  child.on('close',code=>{clearTimeout(timer);if(code===0)resolve();else reject(new Error('Credential email failed'))});
  child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify({email,password}));
 });
}
