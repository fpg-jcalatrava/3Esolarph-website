import {Prisma,PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());const db=new PrismaClient();
const entries=[
 ['srne_314','SRNE','314 Ah, 51.2 V',108000,314,51.2,'Possible SR-SE16B-Pro or SR-EOS15B; exact quoted model unconfirmed. https://www.srnesolar.com/productdetail/Energy-Storage-System-SE-5-15kWh.html'],
 ['pylontech_100','Pylontech','100 Ah',45000,100,null,'Exact model and voltage unconfirmed.'],
 ['dyness_100','Dyness','100 Ah',45000,100,null,'Possible DL5.0 or DL5.0C Pro; exact quoted model and voltage unconfirmed. https://es.dyness.com/Public/Uploads/uploadfile/files/20250828/DL5.0UserManualEN.pdf'],
 ['cst_200','CST','200 Ah',77000,200,null,'Exact model and voltage unconfirmed.'],
 ['genixgreen_200','GENIXGREEN','200 Ah',75000,200,null,'Exact model and voltage unconfirmed.'],
 ['insolar_200','INSOLAR','200 Ah',70000,200,null,'Exact model and voltage unconfirmed.'],
 ['suness_300','SUNESS','300 Ah',89000,300,null,'Possible EV-15.36N; exact quoted model and voltage unconfirmed. https://www.suness.com/old-products/Best-Selling-Powerwall-15kwh-Batteries-51.2v-314ah-300ah-Wall-Mounted-Home-48v-15kwh-Solar-Energy-Storage-Lifepo4-Battery.html'],
 ['suness_314','SUNESS','314 Ah',99000,314,null,'Possible EV-16.08N, EC-MIN 16.08 or iPower-16.08E; exact quoted model and voltage unconfirmed. https://www.suness.com/48v-lithium-battery/15kwh-Solar-power-bank-lfp-lithium-ion-battery-suppliers.html'],
 ['pylontech_314','Pylontech','314 Ah',113000,314,null,'Possible FB-L-16; exact quoted model and voltage unconfirmed. https://en.pylontech.com.cn/products/fidus-battery-plus'],
 ['dyness_powerbrick_sc_314','Dyness','PowerBrick SC, 314 Ah',112000,314,51.2,'PowerBrick SC explicitly named on provided price list; voltage from manufacturer. https://www.dyness.com/Public/Uploads/uploadfile/files/20260605/DynessPowerBrickSCDatasheetEN20260511.pdf'],
 ['cst_324','CST','324 Ah',104000,324,null,'Possible CST-LR-51.2-324; verify manufacturer and exact model with supplier. https://www.cstbattery.com/products'],
 ['genixgreen_324','GENIXGREEN','324 Ah',93000,324,null,'Exact model and voltage unconfirmed.'],
 ['deye_314','Deye','314 Ah',123000,314,null,'Possible SE-F16; exact quoted model and voltage unconfirmed.'],
 ['insolar_400','INSOLAR','400 Ah',124000,400,null,'Exact model and voltage unconfirmed.'],
 ['sunpul_430','SUNPUL','430 Ah',118000,430,null,'Exact model and voltage unconfirmed.']
] as const;
async function main(){await db.$transaction(async tx=>{for(const [key,brand,description,price,ah,voltage,research] of entries){const id=`battery_offer_${key}`;const name=`${brand} — ${description}${key==='dyness_powerbrick_sc_314'?'':' (model unconfirmed)'}`;const details={id,name,category:'Batteries',brand,unit:'pc',ah,voltage,sourceNote:'User-provided battery price list; supplier and date unconfirmed',research};await tx.component.upsert({where:{id},create:{id,name,category:'Batteries',brand,unit:'pc',details:details as Prisma.InputJsonValue},update:{}});if(!await tx.supplierPrice.count({where:{componentId:id}}))await tx.supplierPrice.create({data:{componentId:id,amountCentavos:BigInt(price)*100n,status:'Estimated',source:`User-provided list; model confirmation required. ${research}`.slice(0,300)}})}});console.log(`Added ${entries.length} quoted battery entries where missing; existing prices preserved.`)}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
