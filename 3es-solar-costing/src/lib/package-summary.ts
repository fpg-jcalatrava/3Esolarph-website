import type {Catalog} from './costing';
import {balancedRows,calculateProject} from './costing';
import {commercialTerms,type CommercialFields} from './commercial-input';
import {catalogForInverter,sixKwStartingRows} from './six-kw-itemized';
import {mountingSuggestions} from './mounting-quantities';
import {inverterStringLimit} from './inverter-strings';
import {energyEstimate,plannerBatteryId,plannerInverterId} from './solar-planner';
import {illustrativeBalancedBill} from './package-bill-target';
type Template={id:string;data:unknown};
export type PackageSummary={key:string;kw:number;inverter:string|null;battery:string|null;panels:number|null;batteries:number|null;batteryAh:number|null;batteryKwh:number|null;sameBrand:boolean;rows:number|null;strings:number|null;highlights:string[];targetBill:number|null;billAfterSolar:number|null;monthlySavings:number|null;paybackYears:number|null;priceCentavos:bigint|null};
const fallbackInverters:Record<number,string>={6:'inv6',8:'deye_ref_8kw',10:'deye_ref_10kw',12:'deye_ref_12kw',16:'deye_ref_16kw',18:'deye_ref_18kw'};
export function availablePackageKeys(catalog:Catalog,templates:Template[]){
 const record=(id:string)=>templates.find(t=>t.id===id)?.data as {enabled?:boolean}|undefined;
 return ['6','8','10',...(catalog.packageDefaults?.['10plus']?['10plus']:[]),...['12','12plus','16','18'].filter(key=>catalog.packageDefaults?.[key]&&record(`available_${key}kw`)?.enabled===true)];
}
export function buildPackageSummary(catalog:Catalog,templates:Template[],key:string,commercial:CommercialFields):PackageSummary{
 const record=(id:string)=>templates.find(t=>t.id===id)?.data as Record<string,unknown>|undefined;
 const kw=Number(key.replace('plus','')),defaults=catalog.packageDefaults?.[key]??(key==='6'?catalog.itemizedDefaults:undefined),layout=record(`layout_${key}kw`);
 const inverterId=plannerInverterId(String(record(`inverter_${key}kw`)?.inverter??fallbackInverters[kw]??''));
 const inverter=catalog.components.find(c=>c.id===inverterId&&c.kw===kw&&c.type==='Hybrid');
 const batteryId=plannerBatteryId(defaults?.sixkw_battery?.masterId,inverter?.brand);
 const battery=catalog.components.find(c=>c.id===batteryId&&c.category==='Batteries') as (typeof catalog.components[number]&{ah?:number;voltage?:number;nominalKwh?:number})|undefined;
 const batteryKwh=Number(battery?.nominalKwh??(battery?.ah&&battery?.voltage?battery.ah*battery.voltage/1000:0));
 const panels=Number(defaults?.sixkw_panel?.qty??(key==='6'?10:key==='8'?14:18)),batteries=Number(defaults?.sixkw_battery?.qty??1),rows=Number(layout?.rows??(key==='10'?3:2)),strings=Number(layout?.strings??2);
 const validPanels=Number.isSafeInteger(panels)&&panels>0&&panels<=1000,validBatteries=Number.isSafeInteger(batteries)&&batteries>=0&&batteries<=100;
 const ah=Number(battery?.ah),capacity=Number.isFinite(ah)&&ah>0?`${ah} Ah`:Number.isFinite(batteryKwh)&&batteryKwh>0?`${Number(batteryKwh.toFixed(2))} kWh`:null;
 const summary:PackageSummary={key,kw,inverter:inverter?`${kw} kW hybrid inverter`:null,battery:batteries===0?'No battery':battery?(capacity?`${capacity} battery`:'Battery capacity to be confirmed'):null,panels:validPanels?panels:null,batteries:validBatteries?batteries:null,batteryAh:Number.isFinite(ah)&&ah>0?ah:null,batteryKwh:Number.isFinite(batteryKwh)&&batteryKwh>0?batteryKwh:null,sameBrand:Boolean(batteries>0&&inverter?.brand?.trim()&&battery?.brand?.trim()&&inverter.brand.trim().toLowerCase()===battery.brand.trim().toLowerCase()),rows:Number.isSafeInteger(rows)&&rows>0&&rows<=panels?rows:null,strings:Number.isSafeInteger(strings)&&strings>0?strings:null,highlights:[],targetBill:null,billAfterSolar:null,monthlySavings:null,paybackYears:null,priceCentavos:null};
 if(!inverter||!validPanels||!validBatteries||(batteries>0&&(!battery||!(batteryKwh>0)||(inverter.brand!=='Solis'&&battery.brand?.toLowerCase()!==inverter.brand?.toLowerCase())))||!Number.isSafeInteger(strings)||strings<1||strings>(inverterStringLimit(inverterId,inverter)?.max??0)||!Number.isSafeInteger(rows)||rows<1||rows>panels)return summary;
 if((inverterId==='inv6'||inverterId.startsWith('deye_ref_'))&&panels*620>kw*1600)return summary;
 try{
  const selected=catalogForInverter(catalog,inverterId,key),base=sixKwStartingRows(selected,inverterId,batteryId),mounting=mountingSuggestions(base,panels,rows);if(!mounting)return summary;
  const adjusted=base.map(row=>({...row,qty:mounting[row.id]??row.qty}));
  const result=calculateProject(catalog,{packageKey:key,batteryId,groups:[{componentId:inverterId,quantity:1,batteries}],panelId:'panel',panels,rows:balancedRows(panels,rows),strings,itemized:adjusted,commercial:commercialTerms(commercial)});
  const has=(ids:string[])=>result.lines.some(line=>ids.includes(line.id)&&line.quantity>0);
  summary.highlights=[...(has(['sixkw_rail','sixkw_foot','sixkw_mid','sixkw_end'])?['Solar mounting materials']:[]),...(has(['sixkw_dc_breaker','sixkw_battery_protection','sixkw_ac_breaker','sixkw_ac_mccb','sixkw_dc_spd','sixkw_ac_spd'])?['Electrical protection components']:[]),...(has(['sixkw_pvcable','sixkw_pv_positive','sixkw_pv_negative','sixkw_grid_wire','sixkw_ac_line','sixkw_ac_neutral','sixkw_battery_cable'])?['System wiring and connections']:[]),...(has(['sixkw_labor'])?['Installation labor']:[])];
  if(!result.missing.length){
   summary.priceCentavos=result.financials.total;summary.targetBill=illustrativeBalancedBill(panels,batteries,batteryKwh);
   if(summary.targetBill!==null){const energy=energyEstimate({bill:summary.targetBill,rate:16,daytime:50,shade:10,sun:4.5,performance:85},panels,620,batteries,batteryKwh);summary.billAfterSolar=energy.bill;summary.monthlySavings=energy.savings;summary.paybackYears=energy.savings>0?Number(result.financials.total)/100/(energy.savings*12):null;}
  }
 }catch{/* Incomplete or invalid package settings are shown without a price. */}
 return summary;
}
