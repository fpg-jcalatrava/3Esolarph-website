import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());const db=new PrismaClient();
const entries=[
 {id:'battery_dyness_powerbrick_plus',name:'Dyness PowerBrick Plus — 51.2 V, 314 Ah',brand:'Dyness',model:'PowerBrick Plus',source:'https://www.dyness.com/Public/Uploads/uploadfile/files/20260709/DynessPowerBrickPlusDatasheeten20260520.pdf'},
 {id:'battery_dyness_powerbrick_sc',name:'Dyness PowerBrick SC — 51.2 V, 314 Ah',brand:'Dyness',model:'PowerBrick SC',source:'https://www.dyness.com/Public/Uploads/uploadfile/files/20260605/DynessPowerBrickSCDatasheetEN20260511.pdf'},
 {id:'battery_pylontech_fidus_fb_l_16',name:'Pylontech Fidus Battery Plus FB-L-16 — 51.2 V, 314 Ah',brand:'Pylontech',model:'FB-L-16',source:'https://en.pylontech.com.cn/products/fidus-battery-plus'}
];
async function main(){await db.$transaction(async tx=>{for(const entry of entries){const data={...entry,category:'Batteries',unit:'pc',ah:314,voltage:51.2,nominalKwh:16.076};await tx.component.upsert({where:{id:entry.id},create:{id:entry.id,name:entry.name,category:'Batteries',unit:'pc',brand:entry.brand,details:data as Prisma.InputJsonValue},update:{}});if(!await tx.supplierPrice.count({where:{componentId:entry.id}}))await tx.supplierPrice.create({data:{componentId:entry.id,amountCentavos:null,status:'Pending',source:'Supplier cost and local availability unconfirmed'}})}});console.log('Dyness and Pylontech battery references added; existing prices preserved.')}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
