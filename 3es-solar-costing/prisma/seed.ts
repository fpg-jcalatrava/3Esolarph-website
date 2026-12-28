import { Prisma, PrismaClient } from '@prisma/client';
import { loadEnvConfig } from '@next/env';
import master from '../references/v2.1.7/3ES_Master_Data.json';
loadEnvConfig(process.cwd());
const prisma = new PrismaClient();
async function main() {
  await prisma.$transaction(async tx => {
    for (const c of master.components) {
      const value = c as {id:string;name:string;category:string;unit:string;brand?:string};
      await tx.component.upsert({where:{id:value.id},create:{id:value.id,name:value.name,category:value.category,unit:value.unit,brand:value.brand || null,details:c as Prisma.InputJsonValue},update:{}});
    }
    for (const p of master.prices) {
      // Seed only missing component prices; never replace active or historical records.
      if (await tx.supplierPrice.count({where:{componentId:p.id}})) continue;
      if (p.price !== null && (!Number.isSafeInteger(p.price) || p.price < 0)) throw new Error(`Invalid source price for ${p.id}`);
      const supplier = p.supplier ? await tx.supplier.upsert({where:{name:p.supplier},create:{name:p.supplier},update:{}}) : null;
      await tx.supplierPrice.create({data:{componentId:p.id,supplierId:supplier?.id ?? null,amountCentavos:p.price === null ? null : BigInt(p.price)*100n,status:p.status,source:p.source}});
    }
    for (const t of master.templates) await tx.packageTemplate.upsert({where:{id:t.id},create:{id:t.id,data:t as Prisma.InputJsonValue},update:{}});
    await tx.ruleVersion.upsert({where:{id:'v2.1.7'},create:{id:'v2.1.7',data:master.rules as Prisma.InputJsonValue},update:{}});
  });
  console.log(`Seeded missing v2.1.7 catalog records: ${master.components.length} components, ${master.templates.length} templates.`);
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
