import type {ItemizedRow} from './six-kw-itemized';

/** Planning allowance: 25 m of PV cable, one DC MCB, one DC SPD and one connector pair per string. */
export function stringMaterialQuantities(strings:number):Record<string,string> {
 if(!Number.isSafeInteger(strings)||strings<1||strings>6)throw new Error('Select a valid number of PV strings.');
 return {sixkw_pvcable:String(strings*25),sixkw_dc_breaker:String(strings),sixkw_dc_spd:String(strings),sixkw_pvconn:String(strings)};
}
export function applyStringMaterials(rows:ItemizedRow[],strings:number):ItemizedRow[]{
 const quantities=stringMaterialQuantities(strings);
 const split=rows.some(row=>['sixkw_pv_positive','sixkw_pv_negative'].includes(row.id)&&Number(row.qty)>0);
 return rows.map(row=>quantities[row.id]===undefined?row:split&&row.id==='sixkw_pvcable'?{...row,qty:'0'}:{...row,qty:quantities[row.id]});
}
