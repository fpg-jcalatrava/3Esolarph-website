import {PrismaClient} from '@prisma/client';
import {loadEnvConfig} from '@next/env';
loadEnvConfig(process.cwd());const db=new PrismaClient();
const prices=[['deye_ref_8kw',61000],['deye_ref_10kw',79000],['deye_ref_12kw',88000],['deye_ref_16kw',119000],['deye_ref_18kw',127000]] as const;
async function main(){await db.$transaction(async tx=>{const marker='DEYE_HYBRID_PRICE_LIST_20261204';if(await tx.auditLog.findFirst({where:{action:marker}}))return;for(const [id,pesos] of prices){await tx.component.findUniqueOrThrow({where:{id}});await tx.supplierPrice.updateMany({where:{componentId:id,supersededAt:null},data:{supersededAt:new Date()}});await tx.supplierPrice.create({data:{componentId:id,amountCentavos:BigInt(pesos)*100n,status:'Estimated',source:'User-provided Deye hybrid price list by kW; exact model, supplier and date unconfirmed'}})}await tx.auditLog.create({data:{action:marker,target:'master-pricing',details:{prices}}})});console.log('Deye capacity-based prices recorded; prior price history preserved.')}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
