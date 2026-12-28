import {balancedRows,mounting} from './calculations';
import type {ItemizedRow} from './six-kw-itemized';
/** Keep reviewed package minimums while increasing quantities when the layout needs more. */
export function mountingSuggestions(base:ItemizedRow[],panels:number,rowCount:number):Record<string,string>|null {
 if(!Number.isSafeInteger(panels)||!Number.isSafeInteger(rowCount)||panels<1||rowCount<1||rowCount>panels)return null;
 const layout=mounting(balancedRows(panels,rowCount));
 const calculated:Record<string,number>={sixkw_rail:layout.rails,sixkw_splice:layout.splicers,sixkw_foot:layout.feet,sixkw_mid:layout.midClamps,sixkw_end:layout.endClamps};
 return Object.fromEntries(Object.entries(calculated).map(([id,qty])=>{const reference=Number(base.find(x=>x.id===id)?.qty??0);return [id,String(Math.max(reference,qty))]}));
}
/** Preserve quantities that the estimator has manually changed. */
export function updateMountingRows(current:ItemizedRow[],base:ItemizedRow[],previous:{panels:number;rows:number},next:{panels:number;rows:number}):ItemizedRow[]{
 const old=mountingSuggestions(base,previous.panels,previous.rows),updated=mountingSuggestions(base,next.panels,next.rows);if(!old||!updated)return current;
 return current.map(row=>updated[row.id]!==undefined&&Number(row.qty)===Number(old[row.id])?{...row,qty:updated[row.id]}:row);
}
