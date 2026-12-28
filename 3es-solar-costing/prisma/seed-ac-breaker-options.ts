import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
const breakers=['MCB','MCCB'].flatMap(type=>[40,63,100,120].map(amps=>({id:`ac_${type.toLowerCase()}_${amps}a`,name:`AC ${type} ${amps} A`,category:'Electrical_Protection',unit:'piece'})));
async function main(){
 await db.$transaction(async tx=>{
  for(const breaker of breakers){
   await tx.component.upsert({where:{id:breaker.id},create:{...breaker,details:breaker as Prisma.InputJsonValue},update:{}});
   if(await tx.supplierPrice.count({where:{componentId:breaker.id}})===0)await tx.supplierPrice.create({data:{componentId:breaker.id,amountCentavos:null,status:'Pending',source:'User-requested breaker type and amperage; manufacturer, poles, interrupt rating, suitability and supplier price pending'}});
  }
 });
 console.log('AC MCB and MCCB rating options are available; existing components and prices were preserved.');
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
