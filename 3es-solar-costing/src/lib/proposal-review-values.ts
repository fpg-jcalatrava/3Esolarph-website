import {savedInverterModel} from './review-prefill';
type SavedLine={key?:string;id?:string;category?:string;name?:string};
type Battery={brand?:string|null;details?:unknown}|null|undefined;
/** Values shown to an agent and independently rebuilt by the server. */
export function agentProposalValues(lines:SavedLine[]|undefined,inverterBrand:string,battery:Battery,batteryCount:number){
 const details=battery?.details&&typeof battery.details==='object'&&!Array.isArray(battery.details)?battery.details as {model?:unknown;ah?:unknown;voltage?:unknown}:{};
 const deye=inverterBrand==='Deye',sungrow=inverterBrand==='Sungrow';
 const number=(value:unknown)=>{const n=typeof value==='number'?value:typeof value==='string'&&value.trim()?Number(value):NaN;return Number.isFinite(n)&&n>0?n:0};
 return {inverterModel:savedInverterModel(lines,inverterBrand),batteryBrand:batteryCount?(battery?.brand??(inverterBrand==='Solis'?'':inverterBrand)):'',batteryModel:batteryCount?(typeof details.model==='string'?details.model:deye?'SE-F16':sungrow?'MBL160':''):'',batteryAh:batteryCount?(number(details.ah)||(deye||sungrow?314:0)):0,batteryVoltage:batteryCount?(number(details.voltage)||(deye||sungrow?51.2:0)):0,payment:50,inverterWarranty:'10 years',batteryWarranty:batteryCount?'10 years':'',panelWarranty:'15 years',workmanshipWarranty:'2 years',taxNote:'VAT treatment subject to confirmation.',technical:'on',commercial:'on'};
}
