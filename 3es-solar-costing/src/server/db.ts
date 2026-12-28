import 'server-only';
import { PrismaClient } from '@prisma/client';
const globalPrisma=globalThis as unknown as {costingPrisma?:PrismaClient};
export const db=globalPrisma.costingPrisma ?? new PrismaClient();
if(process.env.NODE_ENV!=='production') globalPrisma.costingPrisma=db;
