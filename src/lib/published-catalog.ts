import 'server-only';
import {cache} from 'react';
import {z} from 'zod';
import {packages as legacyPackages,type Package} from './db';
const offer=z.object({key:z.enum(['6','8','10','10plus','12','12plus','16','18']),slug:z.string().regex(/^[a-z0-9-]+$/).max(80),name:z.string().min(1).max(100),inverterKw:z.number().positive().max(1000),panels:z.number().int().positive().max(1000),panelWatts:z.number().int().positive().max(10000),batteries:z.number().int().min(0).max(100),batteryAh:z.number().positive().nullable(),batteryKwh:z.number().positive().nullable(),sameBrand:z.boolean(),priceCentavos:z.number().int().positive().safe()}).strict();
const catalog=z.object({schemaVersion:z.literal(1),revision:z.string().uuid(),publishedAt:z.string().datetime(),packages:z.array(offer).max(8)}).strict().refine(value=>new Set(value.packages.map(p=>p.key)).size===value.packages.length&&new Set(value.packages.map(p=>p.slug)).size===value.packages.length);
type Catalog=z.infer<typeof catalog>;
export type WebsitePackage=Package&{battery_kwh?:number|null;same_brand?:boolean;catalog_revision?:string};
let lastGood:{catalog:Catalog;received:number}|null=null;
const MAX_STALE_MS=5*60*1000;
/** Server-only allowlisted catalog. Never fall back to legacy prices once integration is enabled. */
export const getWebsitePackages=cache(async ():Promise<WebsitePackage[]>=>{
 const endpoint=process.env.PUBLIC_CATALOG_URL;if(!endpoint)return legacyPackages();
 const token=process.env.PUBLIC_CATALOG_TOKEN;if(!token||token.length<32)return [];
 let snapshot:Catalog|null=null;
 try{
  const url=new URL(endpoint);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Invalid catalog URL');
  const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3000)});
  if(response.status===401||response.status===403||response.status===404){lastGood=null;return []}
  if(!response.ok)throw new Error('Catalog unavailable');
  snapshot=catalog.parse(await response.json());lastGood={catalog:snapshot,received:Date.now()};
 }catch{if(lastGood&&Date.now()-lastGood.received<MAX_STALE_MS)snapshot=lastGood.catalog;else return []}
 return snapshot.packages.map((p,index)=>({id:100000+index,name:p.name,slug:p.slug,inverter_kw:p.inverterKw,panels:p.panels,panel_watts:p.panelWatts,batteries:p.batteries,battery_ah:p.batteryAh??0,battery_kwh:p.batteryKwh,same_brand:p.sameBrand,catalog_revision:snapshot!.revision,price_centavos:p.priceCentavos,description:'A hybrid solar package planned around your property and energy needs.',published:1,display_order:index}));
});
