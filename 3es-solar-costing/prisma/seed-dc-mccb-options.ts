import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
const breakers=[120,160,250].map(amps=>({id:`dc_mccb_${amps}a`,name:`DC MCCB ${amps} A`,category:'Electrical_Protection',unit:'piece'}));
async function main(){
 await db.$transaction(async tx=>{
  for(const breaker of breakers){
   await tx.component.upsert({where:{id:breaker.id},create:{...breaker,details:breaker as Prisma.InputJsonValue},update:{}});
   if(await tx.supplierPrice.count({where:{componentId:breaker.id}})===0)await tx.supplierPrice.create({data:{componentId:breaker.id,amountCentavos:null,status:'Pending',source:'User-requested DC MCCB amperage; voltage, poles, interrupt rating, suitability and supplier price pending'}});
  }
 });
 console.log('DC MCCB rating options are available; existing components and prices were preserved.');
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
