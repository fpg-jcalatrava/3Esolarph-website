import type {CommercialFields} from './commercial-input';
import type {ItemizedRow} from './six-kw-itemized';
const commercialKeys=['markupValue','contingency','extra','discount','vat','roundTo'] as const;
export function validateWholeCommercialAdjustments(values:CommercialFields){
 if(commercialKeys.some(key=>!Number.isSafeInteger(Number(values[key]))))throw new Error('Commercial adjustments must be whole numbers.');
}
export function validateWholeMaterialAdjustments(rows:ItemizedRow[]|undefined){
 if(rows?.some(row=>!Number.isSafeInteger(Number(row.qty))))throw new Error('Material quantities must be whole numbers.');
}
