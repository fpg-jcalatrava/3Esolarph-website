import {PrismaClient, Prisma} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());
const db=new PrismaClient();
const families={small:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/SUN3-3-6-4-5-6KSG06LP1EUBM1-BM2-3394.html',medium:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun7-7-6-8-10-12ksg06lp1eucm3.html',large:'https://www.deyeinverter.com/product/single-phase-low-voltage-hybrid-inverter/sun12-14-16-18ksg01lp1euam3p.html'};
const models=[
 {kw:6,model:'SUN-6K-SG06LP1-EU-CM2',source:families.small,mppt:2,strings:'1+1',accessW:12000,inputW:9600},
 {kw:8,model:'SUN-8K-SG06LP1-EU-CM3',source:families.medium,mppt:3,strings:'2+1+1',accessW:16000,inputW:12800},
 {kw:10,model:'SUN-10K-SG06LP1-EU-CM3',source:families.medium,mppt:3,strings:'2+1+1',accessW:20000,inputW:16000},
 {kw:12,model:'SUN-12K-SG06LP1-EU-CM3',source:families.medium,mppt:3,strings:'2+2+1',accessW:24000,inputW:19200},
 {kw:16,model:'SUN-16K-SG01LP1-EU-AM3-P',source:families.large,mppt:3,strings:'2+2+2',accessW:32000,inputW:25600},
 {kw:18,model:'SUN-18K-SG01LP1-EU-AM3-P',source:families.large,mppt:3,strings:'2+2+2',accessW:36000,inputW:28800},
];
async function main(){for(const m of models){const id=`deye_ref_${m.kw}kw`;const details={id,category:'Inverters',name:`Deye ${m.model}`,brand:'Deye',unit:'pc',kw:m.kw,type:'Hybrid',reference:m};await db.component.upsert({where:{id},create:{id,name:details.name,category:details.category,brand:details.brand,unit:details.unit,details:details as Prisma.InputJsonValue},update:{}});if(!await db.supplierPrice.count({where:{componentId:id}}))await db.supplierPrice.create({data:{componentId:id,amountCentavos:null,status:'Pending',source:'Supplier price not yet confirmed'}});}console.log(`Added missing Deye model references: ${models.length} checked; existing prices retained.`)}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
