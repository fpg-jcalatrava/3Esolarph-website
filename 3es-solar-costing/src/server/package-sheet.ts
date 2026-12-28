import 'server-only';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const run=promisify(execFile);
export async function renderPackageSheet(packages:unknown,format:'summary'|'full'='summary'):Promise<Buffer>{
 const dir=await mkdtemp(path.join(tmpdir(),'3es-packages-'));
 try{
  const input=path.join(dir,'packages.json'),output=path.join(dir,'packages.pdf');
  await writeFile(input,JSON.stringify(packages),{mode:0o600});
  await run(process.env.PROPOSAL_PYTHON||'python3',[path.join(process.cwd(),'scripts/generate-package-sheet.py'),input,output,format],{timeout:30000,maxBuffer:1024*1024});
  const pdf=await readFile(output);if(pdf.length>10*1024*1024||pdf.subarray(0,5).toString()!=='%PDF-')throw new Error('Invalid package sheet');return pdf;
 }finally{await rm(dir,{recursive:true,force:true})}
}
