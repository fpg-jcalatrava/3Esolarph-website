import 'server-only';
import { db } from './db';
import type { Catalog } from '../lib/costing';
import {z} from 'zod';
import {componentRecordLabel} from '../lib/component-label';
const itemizedSchema=z.record(z.object({masterId:z.string().min(1).max(100),qty:z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/)}));
export async function getCatalog():Promise<Catalog> {
  const [components, prices, preset, preset8, preset10, preset10Plus, allPackages] = await Promise.all([db.component.findMany({orderBy:{name:'asc'}}),db.supplierPrice.findMany({where:{supersededAt:null},orderBy:{effectiveAt:'desc'}}),db.packageTemplate.findUnique({where:{id:'itemized_6kw'}}),db.packageTemplate.findUnique({where:{id:'itemized_8kw'}}),db.packageTemplate.findUnique({where:{id:'itemized_10kw'}}),db.packageTemplate.findUnique({where:{id:'itemized_10pluskw'}}),db.packageTemplate.findMany({where:{id:{startsWith:'itemized_'}}})]);
  const itemizedDefaults=preset?itemizedSchema.parse(preset.data):undefined;
  return {packageDefaults:Object.fromEntries(allPackages.flatMap(p=>{const m=/^itemized_(6|8|10|10plus|12|12plus|16|18)kw$/.exec(p.id);const parsed=itemizedSchema.safeParse(p.data);return m&&parsed.success?[[m[1],parsed.data]]:[]})),itemizedDefaults,itemizedDefaults10Plus:preset10Plus?itemizedSchema.parse(preset10Plus.data):undefined,itemizedDefaults8:preset8?itemizedSchema.parse(preset8.data):undefined,itemizedDefaults10:preset10?itemizedSchema.parse(preset10.data):undefined,components:components.map(c=>({...c.details as Catalog['components'][number],name:componentRecordLabel(c),...(c.brand?{brand:c.brand}:{})})),prices:prices.map(p=>({id:p.componentId,price:p.amountCentavos===null?null:Number(p.amountCentavos)/100,status:p.status,source:p.source??undefined}))};
}
export function jsonSafe(value:unknown) { return JSON.parse(JSON.stringify(value,(_key,v)=>typeof v==='bigint'?v.toString():v)); }
