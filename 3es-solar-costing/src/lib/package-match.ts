import type {Catalog} from './costing';
import {catalogForInverter,sixKwStartingRows} from './six-kw-itemized';
import {masterId} from './itemized-master';

export type PackageMatchInput={packageKey:string;inverter:string;batteryId?:string;panels:number;batteries:number;rows:number;strings:number};
type Template={id:string;data:unknown};
const keys=['6','8','10','10plus','12','12plus','16','18'];
const preferred:Record<number,string>={6:'inv6',8:'deye_ref_8kw',10:'deye_ref_10kw',12:'deye_ref_12kw',16:'deye_ref_16kw',18:'deye_ref_18kw'};
const batteries:Record<string,string>={Deye:'battery_deye_se_f16',GoodWe:'battery_gw',Sungrow:'battery_sungrow_pending'};
const object=(value:unknown)=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:undefined;
/** Return only an unambiguous, available package whose equipment and layout exactly match. */
export function exactPackageMatch(catalog:Catalog,templates:Template[],input:PackageMatchInput):string|undefined{
 const records=new Map(templates.map(t=>[t.id,object(t.data)]));
 const source=catalog.packageDefaults?.[input.packageKey],sourceInverter=catalog.components.find(c=>c.id===input.inverter);
 if(!source||!sourceInverter?.kw)return;
 const sourceBattery=input.batteries?(input.batteryId??batteries[sourceInverter.brand??'']):undefined;
 if(input.batteries&&!sourceBattery)return;
 const sourcePanel=source.sixkw_panel?.masterId??masterId('sixkw_panel');
 const isMatch=(key:string)=>{
  const defaults=catalog.packageDefaults?.[key];if(!defaults)return false;
  if(Number(key.replace('plus',''))>=12&&records.get(`available_${key}kw`)?.enabled!==true)return false;
  const inverterId=records.get(`inverter_${key}kw`)?.inverter??preferred[Number(key.replace('plus',''))];
  if(inverterId!==input.inverter)return false;
  const panel=defaults.sixkw_panel?.masterId??masterId('sixkw_panel');if(panel!==sourcePanel)return false;
  const battery=defaults.sixkw_battery?.masterId??batteries[sourceInverter.brand??''];if(input.batteries&&battery!==sourceBattery)return false;
  const layout=records.get(`layout_${key}kw`);if(!layout)return false;
  const rows=sixKwStartingRows(catalogForInverter(catalog,input.inverter,key),input.inverter,sourceBattery);
  return Number(rows.find(r=>r.id==='sixkw_panel')?.qty)===input.panels&&Number(rows.find(r=>r.id==='sixkw_battery')?.qty)===input.batteries&&Number(layout.rows)===input.rows&&Number(layout.strings)===input.strings;
 };
 if(isMatch(input.packageKey))return;
 const matches=keys.filter(key=>key!==input.packageKey&&isMatch(key));
 return matches.length===1?matches[0]:undefined;
}
export function packageDisplayName(key:string){return `${key.replace('plus','')} kW${key.endsWith('plus')?'+':''}`}
