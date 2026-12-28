import {authenticated} from '../../../server/auth';
import {db} from '../../../server/db';
import {getCatalog} from '../../../server/catalog';
import {commercialSchema,commercialTerms} from '../../../lib/commercial-input';
import {validateWholeCommercialAdjustments,validateWholeMaterialAdjustments} from '../../../lib/whole-adjustments';
import {requireAvailableCalculatorInverter} from '../../../lib/calculator-system-type';
import {resolveBattery} from '../../../lib/battery-selection';
import {systemSchema} from '../../../lib/system-input';
import {parseSixKwPayload,sixKwStartingRows,isItemizedHybrid,catalogForInverter} from '../../../lib/six-kw-itemized';
import {balancedRows,calculateProject} from '../../../lib/costing';
import {resolvePackageMatch,matchedPackageDefaults} from '../../../server/package-match';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 if(!await authenticated())return new Response('Unauthorized',{status:401,headers:{'Cache-Control':'no-store'}});
 const origin=request.headers.get('origin'), host=request.headers.get('host');
 try{if(!origin||!host||new URL(origin).host!==host)return new Response('Invalid origin',{status:403});}catch{return new Response('Invalid origin',{status:403});}
 if(Number(request.headers.get('content-length')||0)>65536)return new Response('Request too large',{status:413});
 try{
  const form=await request.formData();const raw=Object.fromEntries(form);const system=systemSchema.parse(raw);let commercialSettings=commercialSchema.parse(raw);const catalog=await getCatalog();
  validateWholeCommercialAdjustments(commercialSettings);requireAvailableCalculatorInverter(catalog,system.inverter);
  const batteryId=resolveBattery(catalog,system.inverter,system.batteryId,system.batteries);
  let rows=isItemizedHybrid(catalog,system.inverter)?parseSixKwPayload(raw.itemized,catalog).map(row=>({...row,price:sixKwStartingRows(catalogForInverter(catalog,system.inverter,system.packageKey),system.inverter,batteryId).find(item=>item.id===row.id)!.price})):undefined;
  validateWholeMaterialAdjustments(rows);
  let packageKey=system.packageKey??String(catalog.components.find(c=>c.id===system.inverter)?.kw??6),matchedFrom:string|undefined,matchCandidate:string|undefined;
  if(rows&&catalog.packageDefaults?.[packageKey]){
   const request={...system,packageKey,batteryId};const result=await resolvePackageMatch(catalog,request,commercialSettings,rows);
   if(result.match){if(result.blocked)matchCandidate=result.match;else{const matched=await matchedPackageDefaults(catalog,request,result.match);matchedFrom=packageKey;packageKey=result.match;commercialSettings=matched.settings;rows=matched.rows;}}
  }
  validateWholeCommercialAdjustments(commercialSettings);validateWholeMaterialAdjustments(rows);
  const input={packageKey,batteryId,groups:[{componentId:system.inverter,quantity:1,batteries:system.batteries}],panelId:'panel',panels:system.panels,rows:balancedRows(system.panels,system.rows),strings:system.strings,itemized:rows,commercial:commercialTerms(commercialSettings)};
  calculateProject(catalog,input);
  const payload={inverter:system.inverter,packageKey,...(matchedFrom?{matchedFrom}:{}),...(matchCandidate?{matchCandidate}:{}),...(batteryId?{batteryId}:{}),panels:String(system.panels),rows:String(system.rows),strings:String(system.strings),batteries:String(system.batteries),...commercialSettings,...(rows?{itemized:JSON.stringify(rows)}:{})};
  await db.calculationPreview.deleteMany({where:{expiresAt:{lt:new Date()}}});
  const preview=await db.calculationPreview.create({data:{payload,expiresAt:new Date(Date.now()+3600000)}});
  return new Response(null,{status:303,headers:{Location:`/?preview=${preview.id}`,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
 }catch(error){console.error('Invalid calculation request',error instanceof Error?error.message:'unknown error');const message=error instanceof Error&&['Commercial adjustments must be whole numbers.','Material quantities must be whole numbers.','Grid-tied project costing is not available yet. Select a hybrid inverter.'].includes(error.message)?error.message:'Check the system configuration and itemized quantities and prices.';return new Response(message,{status:400,headers:{'Cache-Control':'no-store'}})}
}
