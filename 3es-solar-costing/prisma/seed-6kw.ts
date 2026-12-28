import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
import {sixKwReference} from '../src/lib/six-kw-reference';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
async function main(){await db.$transaction(async tx=>{for(const item of sixKwReference){
 const category='category' in item?item.category:'Itemized_6kW';
 const details={id:item.id,name:item.name,category,unit:item.unit};
 await tx.component.upsert({where:{id:item.id},create:{...details,details:details as Prisma.InputJsonValue},update:{}});
 if(await tx.supplierPrice.count({where:{componentId:item.id}})===0)await tx.supplierPrice.create({data:{componentId:item.id,amountCentavos:BigInt(item.price)*100n,status:'Estimated',source:'User-provided 6 kW worksheet; site-specific reference'}});
 }});console.log(`Added missing 6 kW reference entries; ${sixKwReference.length} items checked.`)}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
