import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {describe,it,expect} from 'vitest';
import example from '../../references/proposals/example.json';
import {illustrativeSolarEstimate} from '../../src/lib/proposal-solar-estimate';

const run=promisify(execFile);
const generator=path.join(process.cwd(),'references/proposals/generate_proposal.py');

async function pdfText(document:unknown){
 const dir=await mkdtemp(path.join(tmpdir(),'3es-proposal-test-'));
 try{
  const input=path.join(dir,'input.json'),output=path.join(dir,'proposal.pdf');
  await writeFile(input,JSON.stringify(document));
  await run(process.env.PROPOSAL_PYTHON||'python3',[generator,input,output],{timeout:30000});
  const pdf=await readFile(output);
  expect(pdf.subarray(0,5).toString()).toBe('%PDF-');
  const extracted=await run(process.env.PROPOSAL_PYTHON||'python3',['-c','from pypdf import PdfReader; import sys; print("\\n".join(page.extract_text() or "" for page in PdfReader(sys.argv[1]).pages))',output],{timeout:15000});
  return extracted.stdout.replace(/\s+/g,' ');
 }finally{await rm(dir,{recursive:true,force:true})}
}

describe('proposal PDF savings paths',()=>{
 it('prints a saved Solar Planner estimate as the customer bill',async()=>{
  const text=await pdfText({...example,solar_estimate:{bill:10000,rate:16,daytime:50,shade:10,sun:4.5,performance:85,estimatedBill:2000,monthlySavings:8000,dailyGeneration:20.4}});
  expect(text).toContain('YOUR MONTHLY ELECTRICITY');
  expect(text).toContain('Before solar');
  expect(text).toContain('PHP 10,000');
  expect(text).toContain('PHP 2,000');
  expect(text).toContain('PHP 8,000');
  expect(text).toContain('Based on an estimated monthly bill of PHP 10,000');
  expect(text).toContain('Estimated investment recovery');
  expect(text).not.toContain('Sample illustration of what this package can provide');
  expect(text).not.toContain('Sample monthly bill');
  expect(text).not.toContain('A personal savings assessment');
 },20000);
 it('prints a labelled sample illustration when no customer bill was saved',async()=>{
  const sample=illustrativeSolarEstimate(6200,1,16.08)!;
  const text=await pdfText({...example,selling_price:350000,solar_estimate:sample});
  expect(text).toContain('Sample illustration of what this package can provide');
  expect(text).toContain("Actual figures depend on the customer's electricity bill, usage, and the system parameters");
  expect(text).toContain('SAMPLE MONTHLY ELECTRICITY');
  expect(text).toContain('Sample monthly bill');
  expect(text).toContain('PHP 9,000');
  expect(text).toContain("It is not the customer's bill");
  expect(text).toContain('Sample investment recovery');
  expect(text).not.toContain('YOUR MONTHLY ELECTRICITY');
  expect(text).not.toContain('Before solar');
  expect(text).not.toContain('Based on an estimated monthly bill');
  expect(text).not.toContain('A personal savings assessment');
 },20000);
 it('keeps the personal savings assessment when no estimate can be computed',async()=>{
  const text=await pdfText(example);
  expect(text).toContain('A personal savings assessment');
  expect(text).toContain('once we review your electricity bill and usage pattern');
  expect(text).not.toContain('Sample monthly bill');
  expect(text).not.toContain('YOUR MONTHLY ELECTRICITY');
  expect(text).not.toContain('PHP 9,000');
 },20000);
});
