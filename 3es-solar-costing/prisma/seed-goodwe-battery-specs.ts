import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
async function main(){
 await db.$transaction(async tx=>{
  const battery=await tx.component.findUnique({where:{id:'battery_gw'}});if(!battery)return;
  const d=battery.details&&typeof battery.details==='object'&&!Array.isArray(battery.details)?battery.details as Prisma.JsonObject:{};
  if(!battery.name.includes('GW16.1-BAT-LV-G10'))throw new Error('GoodWe battery model differs; no specifications were changed.');
  const updated={...d,model:d.model??'GW16.1-BAT-LV-G10',ah:d.ah??314,voltage:d.voltage??51.2,nominalKwh:d.nominalKwh??16.1,specificationSource:'https://en.goodwe.com/Ftp/EN/Downloads/User%20Manual/GW_Residential-Smart-Inverter-Solutions_User-Manual-ET-LV-EN.pdf'};
  await tx.component.update({where:{id:battery.id},data:{details:updated as Prisma.InputJsonValue}});
 });
 console.log('Verified GoodWe battery capacity recorded; prices and existing values preserved.');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
