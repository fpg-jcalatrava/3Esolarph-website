import 'server-only';
import {createHash} from 'node:crypto';
import {db} from './db';
import {getPackageSummaries} from './package-summaries';
import {publicCatalogSchema,type PublicCatalog} from '../lib/public-catalog';
import type {PackageSummary} from '../lib/package-summary';
const slugs:Record<string,string>={'6':'6kw-hybrid','8':'8kw-hybrid','10':'10kw-hybrid','10plus':'10kw-hybrid-plus','12':'12kw-hybrid','12plus':'12kw-hybrid-plus','16':'16kw-hybrid','18':'18kw-hybrid'};
export function publicOffer(p:PackageSummary){
 if(p.priceCentavos===null||p.priceCentavos<=0n||p.priceCentavos>BigInt(Number.MAX_SAFE_INTEGER)||p.panels===null||p.batteries===null||!p.inverter||(p.batteries>0&&!p.batteryKwh))return null;
 return {key:p.key,slug:slugs[p.key],name:`${p.kw} kW Hybrid${p.key.endsWith('plus')?' Plus':''}`,inverterKw:p.kw,panels:p.panels,panelWatts:620,batteries:p.batteries,batteryAh:p.batteryAh,batteryKwh:p.batteryKwh,sameBrand:p.sameBrand,priceCentavos:Number(p.priceCentavos)};
}
export async function getPublicOfferPreview(){const summaries=await getPackageSummaries();const offers=summaries.map(publicOffer).filter((p):p is NonNullable<typeof p>=>p!==null);return {summaries,offers,hash:createHash('sha256').update(JSON.stringify(offers)).digest('hex')}}
export async function getPublishedCatalog():Promise<PublicCatalog|null>{const row=await db.packageTemplate.findUnique({where:{id:'public_catalog_current'}});if(!row)return null;return publicCatalogSchema.parse(row.data)}
