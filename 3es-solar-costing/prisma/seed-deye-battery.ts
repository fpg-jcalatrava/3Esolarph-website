import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());const db=new PrismaClient();
async function main(){await db.$transaction(async tx=>{
 const id='battery_deye_se_f16';const details={id,category:'Batteries',name:'Deye SE-F16 — 51.2 V, 314 Ah',brand:'Deye',unit:'pc',ah:314,voltage:51.2,nominalKwh:16,source:'https://deyeess.com/wp-content/uploads/2026/10/Deye-ESS-Brochure_Global_202610282.pdf'};
 await tx.component.upsert({where:{id},create:{id,category:details.category,name:details.name,brand:details.brand,unit:details.unit,details:details as Prisma.InputJsonValue},update:{}});
 if(!await tx.supplierPrice.count({where:{componentId:id}}))await tx.supplierPrice.create({data:{componentId:id,amountCentavos:11800000n,status:'Estimated',source:'Existing 6 kW battery cost assumption; confirm SE-F16 supplier quote'}});
 const six=await tx.component.findUnique({where:{id:'sixkw_battery'}});if(six&&six.name==='51.2 V battery — 6 kW reference')await tx.component.update({where:{id:six.id},data:{name:details.name,brand:'Deye',details:{...(six.details as Prisma.JsonObject),name:details.name,brand:'Deye',model:'SE-F16',ah:314,voltage:51.2,source:details.source} as Prisma.InputJsonValue}});
 });console.log('Deye SE-F16 reference added; existing prices and projects preserved.')}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
