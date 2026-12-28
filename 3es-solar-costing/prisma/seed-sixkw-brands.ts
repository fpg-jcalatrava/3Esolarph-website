import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());const db=new PrismaClient();
async function main(){await db.$transaction(async tx=>{
 const entries=[{id:'sungrow_mg6rl',category:'Inverters',name:'Sungrow MG6RL',unit:'pc',brand:'Sungrow',kw:6,type:'Hybrid',source:'https://dl.sungrowpower.com/en/products'},{id:'battery_sungrow_pending',category:'Batteries',name:'Sungrow battery — model and compatibility pending',unit:'pc',brand:'Sungrow',source:'Battery model, compatibility and supplier price require confirmation'}];
 for(const c of entries){await tx.component.upsert({where:{id:c.id},create:{id:c.id,category:c.category,name:c.name,unit:c.unit,brand:c.brand,details:c as Prisma.InputJsonValue},update:{}});if(!await tx.supplierPrice.count({where:{componentId:c.id}}))await tx.supplierPrice.create({data:{componentId:c.id,amountCentavos:null,status:'Pending',source:'Supplier price and exact specification not confirmed'}})}
 const old=await tx.component.findUnique({where:{id:'inv10'}});if(old?.name==='S6-EH1P6KL-PLUS'){const details={...(old.details as Prisma.JsonObject),name:'S6-EH1P6K-L-PLUS',source:'https://cmsdata.solisinverters.com/uploads/file/Solis-Global-Brochure-V3%2C9.pdf'};await tx.component.update({where:{id:old.id},data:{name:String(details.name),details:details as Prisma.InputJsonValue}})}
 });console.log('6 kW model references updated; existing prices and project records preserved.')}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
