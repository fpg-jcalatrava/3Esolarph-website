import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
const wires=[35,50,70].map(size=>({id:`battery_wire_${size}_mm2`,name:`Battery DC wire ${size} mm²`,category:'Cables',unit:'meter'}));
async function main(){await db.$transaction(async tx=>{for(const wire of wires){await tx.component.upsert({where:{id:wire.id},create:{...wire,details:wire as Prisma.InputJsonValue},update:{}});if(await tx.supplierPrice.count({where:{componentId:wire.id}})===0)await tx.supplierPrice.create({data:{componentId:wire.id,amountCentavos:null,status:'Pending',source:'Requested battery wire size; cable specification and supplier price pending'}})}});console.log('Battery wire sizes added; existing prices preserved.')}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect());
