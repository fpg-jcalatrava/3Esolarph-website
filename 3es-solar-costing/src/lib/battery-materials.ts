import type {ItemizedRow} from './six-kw-itemized';
import {sixKwReference} from './six-kw-reference';
/** Provisional planning quantities, scaled from the package's own reviewed baseline. */
export const batteryMaterialIds=['sixkw_battery_cable','sixkw_battery_lugs','sixkw_battery_protection'] as const;
export function updateBatteryMaterials(current:ItemizedRow[],base:ItemizedRow[],previous:number,next:number):ItemizedRow[]{
 if(!Number.isSafeInteger(previous)||!Number.isSafeInteger(next)||previous<0||next<0)return current;
 const baseBatteries=Number(base.find(row=>row.id==='sixkw_battery')?.qty??1);
 const denominator=baseBatteries>0?baseBatteries:1;
 return current.map(row=>{
  if(!batteryMaterialIds.includes(row.id as typeof batteryMaterialIds[number]))return row;
  if(row.id==='sixkw_battery_protection')return {...row,qty:String(next)};
  const baseQty=Number(baseBatteries>0?base.find(item=>item.id===row.id)?.qty??0:sixKwReference.find(item=>item.id===row.id)?.qty??0);const currentQty=Number(row.qty);
  if(!Number.isFinite(currentQty)||!Number.isFinite(baseQty))return row;
  const nextQty=next===0?0:Math.max(0,currentQty+(next-previous)*baseQty/denominator);
  return {...row,qty:String(Math.round(nextQty*100)/100)};
 });
}
