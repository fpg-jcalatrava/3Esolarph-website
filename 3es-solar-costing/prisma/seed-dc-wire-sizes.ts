import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
const wires=[
 {id:'dc_wire_4_0_mm2',name:'DC PV wire 4.0 mm²',category:'Cables',unit:'meter'},
 {id:'dc_wire_6_0_mm2',name:'DC PV wire 6.0 mm²',category:'Cables',unit:'meter'},
];
async function main(){
 await db.$transaction(async tx=>{
  for(const wire of wires){
   await tx.component.upsert({where:{id:wire.id},create:{...wire,details:wire as Prisma.InputJsonValue},update:{}});
   if(await tx.supplierPrice.count({where:{componentId:wire.id}})===0)await tx.supplierPrice.create({data:{componentId:wire.id,amountCentavos:null,status:'Pending',source:'DC PV wire size requested; supplier price and cable specification pending'}});
  }
 });
 console.log('DC PV wire sizes are available; existing components and prices were preserved.');
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
