import 'server-only';
import {db} from './db';
import {getCommercialDefaults} from './commercial-defaults';
import {agentMaterialRows} from '../lib/agent-calculation';
import {commercialSchema,commercialTerms,type CommercialFields} from '../lib/commercial-input';
import {exactPackageMatch,type PackageMatchInput} from '../lib/package-match';
import type {Catalog} from '../lib/costing';
import type {ItemizedRow} from '../lib/six-kw-itemized';
const ignored=new Set(['sixkw_inverter','sixkw_panel','sixkw_battery','sixkw_battery_protection']);
const sameCommercial=(a:CommercialFields,b:CommercialFields)=>JSON.stringify(commercialTerms(a),(_k,v)=>typeof v==='bigint'?v.toString():v)===JSON.stringify(commercialTerms(b),(_k,v)=>typeof v==='bigint'?v.toString():v);
export async function resolvePackageMatch(catalog:Catalog,input:PackageMatchInput,commercial?:CommercialFields,rows?:ItemizedRow[],comparePrices=false){
 const templates=await db.packageTemplate.findMany({where:{OR:[{id:{startsWith:'layout_'}},{id:{startsWith:'inverter_'}},{id:{startsWith:'available_'}}]}});
 const match=exactPackageMatch(catalog,templates,input);if(!match)return {match:undefined,blocked:false};
 if(commercial&&rows){
  const settings=(await getCommercialDefaults(input.packageKey==='10plus'?1010:input.packageKey==='12plus'?1012:Number(input.packageKey))).settings;
  const layout=templates.find(t=>t.id===`layout_${input.packageKey}kw`)?.data as {strings?:number}|undefined;
  let expected:ItemizedRow[];try{expected=agentMaterialRows(catalog,{...input,defaultStrings:Number(layout?.strings??2)});}catch{return {match,blocked:true}}
  const byId=new Map(expected.map(row=>[row.id,row]));
  const custom=rows.length!==expected.length||rows.some(row=>{const original=byId.get(row.id);return !original||(!ignored.has(row.id)&&Number(row.qty)!==Number(original.qty))||(comparePrices&&(row.price===''||original.price===''?row.price!==original.price:Number(row.price)!==Number(original.price)))});
  if(custom||!sameCommercial(commercialSchema.parse(commercial),settings))return {match,blocked:true};
 }
 return {match,blocked:false};
}
export async function matchedPackageDefaults(catalog:Catalog,input:PackageMatchInput,key:string){
 const [commercial,layout]=await Promise.all([getCommercialDefaults(key==='10plus'?1010:key==='12plus'?1012:Number(key)),db.packageTemplate.findUnique({where:{id:`layout_${key}kw`}})]);
 const data=layout?.data as {strings?:number}|null;
 return {settings:commercial.settings,rows:agentMaterialRows(catalog,{...input,packageKey:key,defaultStrings:Number(data?.strings??2)})};
}
