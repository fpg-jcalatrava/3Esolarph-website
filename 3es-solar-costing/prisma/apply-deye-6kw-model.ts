import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
async function main(){await db.$transaction(async tx=>{
 const component=await tx.component.findUnique({where:{id:'inv6'}});
 if(component&&component.name==='Deye 6 kW (model pending)'){
  const details={...(component.details as Prisma.JsonObject),name:'Deye SUN-6K-SG06LP1-EU-CM2',model:'SUN-6K-SG06LP1-EU-CM2',source:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/SUN3-3-6-4-5-6KSG06LP1EUBM1-BM2-3394.html'};
  await tx.component.update({where:{id:'inv6'},data:{name:String(details.name),details:details as Prisma.InputJsonValue}});
 }
 const item=await tx.component.findUnique({where:{id:'sixkw_inverter'}});
 if(item&&item.name==='6 kW Deye inverter — 6 kW reference'){
  const details={...(item.details as Prisma.JsonObject),name:'Deye SUN-6K-SG06LP1-EU-CM2 — 6 kW reference'};
  await tx.component.update({where:{id:item.id},data:{name:String(details.name),details:details as Prisma.InputJsonValue}});
 }
 });console.log('6 kW model reference updated; existing prices and projects preserved.')}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
