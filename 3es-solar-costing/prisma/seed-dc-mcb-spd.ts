import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
async function main(){
 await db.$transaction(async tx=>{
  for(const {id,oldName,name} of [
   {id:'dc',oldName:'DC MCB',name:'DC MCB 25 A'},
   {id:'dspd',oldName:'DC SPD',name:'DC SPD 500 V'},
   {id:'aspd',oldName:'AC SPD',name:'AC SPD 375 V'},
  ]){
   const component=await tx.component.findUniqueOrThrow({where:{id}});
   if(component.name===oldName){
    const details=component.details&&typeof component.details==='object'&&!Array.isArray(component.details)?component.details as Prisma.JsonObject:{};
    await tx.component.update({where:{id},data:{name,details:{...details,name} as Prisma.InputJsonValue}});
   }
  }
  const breaker={id:'dc_mcb_32a',name:'DC MCB 32 A',category:'Electrical_Protection',unit:'piece'};
  await tx.component.upsert({where:{id:breaker.id},create:{...breaker,details:breaker as Prisma.InputJsonValue},update:{}});
  if(await tx.supplierPrice.count({where:{componentId:breaker.id}})===0)await tx.supplierPrice.create({data:{componentId:breaker.id,amountCentavos:null,status:'Pending',source:'DC MCB 32 A: supplier price and electrical ratings pending confirmation'}});
 });
 console.log('DC MCB and SPD options updated; existing component links and prices preserved.');
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
