import 'server-only';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const run=promisify(execFile);
export type SheetMail={to:string;cc?:string;subject:string;body:string;filename:string};
export async function sendSheetEmail(mail:SheetMail,pdf:Buffer):Promise<{clientAccepted:boolean;bccAccepted:boolean;ccAccepted:boolean}>{
 const dir=await mkdtemp(path.join(tmpdir(),'3es-package-mail-'));
 try{
  const input=path.join(dir,'email.json'),attachment=path.join(dir,'sheet.pdf');
  await writeFile(input,JSON.stringify({...mail,bcc:'admin@3esolarph.com'}),{mode:0o600});await writeFile(attachment,pdf,{mode:0o600});
  const result=await run(process.env.PROPOSAL_PYTHON||'python3',[path.join(process.cwd(),'scripts/send-quotation.py'),input,attachment],{timeout:60000,maxBuffer:1024*1024});
  const status=JSON.parse(result.stdout) as Record<string,unknown>;
  if(typeof status.clientAccepted!=='boolean'||typeof status.bccAccepted!=='boolean'||typeof status.ccAccepted!=='boolean')throw new Error('Invalid SMTP result');
  return {clientAccepted:status.clientAccepted,bccAccepted:status.bccAccepted,ccAccepted:status.ccAccepted};
 }finally{await rm(dir,{recursive:true,force:true})}
}
