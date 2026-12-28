import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
const wires=[
 {id:'ac_wire_8_0_mm2',name:'AC wire 8.0 mm²',category:'Cables',unit:'meter'},
 {id:'ac_wire_14_0_mm2',name:'AC wire 14.0 mm²',category:'Cables',unit:'meter'},
 {id:'ac_wire_22_0_mm2',name:'AC wire 22.0 mm²',category:'Cables',unit:'meter'},
];
async function main(){
 await db.$transaction(async tx=>{
  for(const wire of wires){
   await tx.component.upsert({where:{id:wire.id},create:{...wire,details:wire as Prisma.InputJsonValue},update:{}});
   if(await tx.supplierPrice.count({where:{componentId:wire.id}})===0)await tx.supplierPrice.create({data:{componentId:wire.id,amountCentavos:null,status:'Pending',source:'AC wire size requested; supplier price and conductor specification pending'}});
  }
 });
 console.log('AC wire sizes are available; existing components and prices were preserved.');
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
