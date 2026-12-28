import 'server-only';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const run=promisify(execFile);
export async function renderProposal(document:unknown):Promise<Buffer>{
 const dir=await mkdtemp(path.join(tmpdir(),'3es-proposal-'));
 try{const input=path.join(dir,'input.json'),output=path.join(dir,'proposal.pdf');await writeFile(input,JSON.stringify(document),{mode:0o600});await run(process.env.PROPOSAL_PYTHON||'python3',[path.join(process.cwd(),'references/proposals/generate_proposal.py'),input,output],{timeout:30000,maxBuffer:1024*1024});const pdf=await readFile(output);if(pdf.length>10*1024*1024||pdf.subarray(0,5).toString()!=='%PDF-')throw new Error('Invalid proposal output');return pdf}finally{await rm(dir,{recursive:true,force:true})}
}
