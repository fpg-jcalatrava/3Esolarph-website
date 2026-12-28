import ExcelJS from 'exceljs';
import { authenticated } from '../../../../../server/auth';
import { db } from '../../../../../server/db';
import { spreadsheetText } from '../../../../../lib/export-safety';
export const dynamic='force-dynamic';
type Line={name:string;category:string;unit:string;quantity:number;unitCentavos:string|null;subtotal:string|null;priceStatus:string};
type Snapshot={calculation:{pvWatts:number;lines:Line[];financials:{direct:string;total:string;profit:string}}};
const pesos=(v:string|null)=>v===null?null:Number(BigInt(v))/100;
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
 if(!await authenticated())return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 const type=new URL(request.url).searchParams.get('type');if(type!=='internal'&&type!=='rfq')return new Response('Invalid export type',{status:400});
 const {id}=await params;const requested=new URL(request.url).searchParams.get('revision');const revision=requested===null?undefined:Number(requested);if(revision!==undefined&&(!Number.isSafeInteger(revision)||revision<1))return new Response('Invalid revision',{status:400});const project=await db.project.findUnique({where:{id},include:{customer:true,revisions:{where:revision===undefined?undefined:{number:revision},orderBy:{number:'desc'},take:1}}});if(!project?.revisions[0])return new Response('Not found',{status:404});
 const snapshot=project.revisions[0].snapshot as unknown as Snapshot;
 const book=new ExcelJS.Workbook();book.creator='3ES Solar';const sheet=book.addWorksheet(type==='rfq'?'Supplier RFQ':'Internal costing');
 sheet.addRow([type==='rfq'?'PRELIMINARY SUPPLIER REQUEST':'PRELIMINARY INTERNAL COSTING']);sheet.addRow(['Project',spreadsheetText(project.name)]);sheet.addRow(['Customer',spreadsheetText(project.customer?.name)]);sheet.addRow(['Reference',spreadsheetText(project.reference)]);sheet.addRow(['Status','Draft — verify specifications and quantities']);sheet.addRow([]);
 if(type==='rfq'){
  sheet.addRow(['Component','Specification / model','Quantity','Unit','Offered brand','Offered model','Quoted unit price','Quoted subtotal','Availability','Lead time','Warranty','Supplier remarks']);
  for(const l of snapshot.calculation.lines.filter(l=>l.quantity>0&&l.category!=='Labor_Services')) sheet.addRow([spreadsheetText(l.name),spreadsheetText(l.name),l.quantity,spreadsheetText(l.unit),'','','','','','','','']);
 }else{
  sheet.addRow(['Component','Category','Quantity','Unit','Unit cost (PHP)','Subtotal (PHP)','Price status']);
  for(const l of snapshot.calculation.lines.filter(l=>l.quantity>0))sheet.addRow([spreadsheetText(l.name),spreadsheetText(l.category),l.quantity,spreadsheetText(l.unit),pesos(l.unitCentavos),pesos(l.subtotal),spreadsheetText(l.priceStatus)]);
  sheet.addRow([]);sheet.addRow(['Direct cost','','','',pesos(snapshot.calculation.financials.direct)]);sheet.addRow(['Estimated selling price','','','',pesos(snapshot.calculation.financials.total)]);sheet.addRow(['Estimated gross profit','','','',pesos(snapshot.calculation.financials.profit)]);
 }
 sheet.getRow(1).font={bold:true,color:{argb:'FF145438'},size:16};sheet.getRow(7).font={bold:true};sheet.views=[{state:'frozen',ySplit:7}];sheet.columns.forEach(c=>{c.width=22});sheet.getColumn(1).width=34;
 const buffer=await book.xlsx.writeBuffer();
 return new Response(new Uint8Array(buffer),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="${type}-${project.reference}.xlsx"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
