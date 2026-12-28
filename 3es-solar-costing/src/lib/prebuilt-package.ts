import {z} from 'zod';
import {commercial} from './calculations';
import {commercialDefaults,commercialSchema,commercialTerms} from './commercial-input';
import {mountingSuggestions} from './mounting-quantities';
import {updateBatteryMaterials} from './battery-materials';
import type {ItemizedRow} from './six-kw-itemized';
import {stringMaterialQuantities} from './string-materials';
import {inverterStringLimit,type PvStringConfiguration} from './inverter-strings';

const quantity=z.string().regex(/^\d{1,6}(?:\.\d{1,2})?$/).refine(v=>Number(v)>0,'Enter a quantity greater than zero.');
export const prebuiltSchema=z.object({
 version:z.number().int().min(0),name:z.string().trim().min(2).max(120),brand:z.string().trim().max(100).optional(),inverterId:z.string().min(1).max(100),
 lines:z.array(z.object({componentId:z.string().min(1).max(100),quantity,optional:z.boolean()})).max(100),
 commercial:commercialSchema,notes:z.string().trim().max(2000),
 equipmentReference:z.enum(['6','8','10','10plus','12','12plus','16','18']).optional(),
 panelRows:z.number().int().min(1).max(1000).optional(),
 pvStrings:z.number().int().min(1).max(6).optional(),
 excludedMaterials:z.array(z.string().refine(id=>['sixkw_rail','sixkw_splice','sixkw_foot','sixkw_mid','sixkw_end','sixkw_battery_cable','sixkw_battery_lugs','sixkw_battery_protection','sixkw_pvcable','sixkw_pv_positive','sixkw_pv_negative','sixkw_dc_breaker','sixkw_dc_spd','sixkw_pvconn'].includes(id))).max(14).optional(),
}).superRefine((value,ctx)=>{const ids=value.lines.map(line=>line.componentId);if(ids.includes(value.inverterId)||new Set(ids).size!==ids.length)ctx.addIssue({code:'custom',path:['lines'],message:'Each component can appear only once.'});});
export type PrebuiltPackage=z.infer<typeof prebuiltSchema>;
export type PrebuiltComponent={id:string;name:string;category:string;unit:string;priceCentavos:string|null;status:string;kw?:number;brand?:string;pvStringLimit?:PvStringConfiguration};
export function createEquipmentAddOn(value:PrebuiltPackage,component:PrebuiltComponent|undefined,category:'Batteries'|'Solar_Panels',quantity:string){
 if(!component||component.category!==category)throw new Error('Choose a valid component from Master Pricing.');
 if(!/^\d{1,4}$/.test(quantity)||Number(quantity)<1||Number(quantity)>1000)throw new Error('Enter a whole-number quantity between 1 and 1,000.');
 if(component.id===value.inverterId||value.lines.some(line=>line.componentId===component.id))throw new Error('This component is already in the package.');
 return {componentId:component.id,quantity:String(Number(quantity)),optional:true};
}
export const emptyPrebuilt=():PrebuiltPackage=>({version:0,name:'',inverterId:'',lines:[],commercial:{...commercialDefaults},notes:''});
export const hundredths=(value:string)=>{const [whole,fraction='']=value.split('.');return BigInt(whole)*100n+BigInt((fraction+'00').slice(0,2));};
export type EquipmentReference={id:string;label:string;rows:ItemizedRow[];masterIds:Record<string,string>;strings?:number};
const panelMaterialIds=['sixkw_rail','sixkw_splice','sixkw_foot','sixkw_mid','sixkw_end'];
const stringMaterialIds=['sixkw_pvcable','sixkw_pv_positive','sixkw_pv_negative','sixkw_dc_breaker','sixkw_dc_spd','sixkw_pvconn'];
const batteryMaterialIds=['sixkw_battery_cable','sixkw_battery_lugs','sixkw_battery_protection'];
/** Calculate additional allowances separately so they never silently replace base package materials. */
export function prebuiltEquipmentMaterials(value:PrebuiltPackage,components:PrebuiltComponent[],selectedOptional:string[],reference?:EquipmentReference){
 const selected=new Set(selectedOptional),lookup=new Map(components.map(c=>[c.id,c]));
 const equipment=value.lines.filter(l=>!l.optional||selected.has(l.componentId));
 const count=(category:string)=>equipment.filter(l=>lookup.get(l.componentId)?.category===category).reduce((n,l)=>n+Number(l.quantity),0);
 const panels=count('Solar_Panels'),batteries=count('Batteries');
 if(!Number.isSafeInteger(panels)||!Number.isSafeInteger(batteries))throw new Error('Panel and battery quantities must be whole numbers.');
 if(!panels&&!batteries)return [];
 if(!reference)throw new Error('Select a package reference for equipment materials.');
 const exclusions=new Set(value.excludedMaterials??[]),suggested=panels?mountingSuggestions(reference.rows,panels,value.panelRows??Math.min(2,panels)):{};
 if(!suggested)throw new Error('Panel rows must not exceed the selected panel quantity.');
 const strings=panels?(value.pvStrings??Math.min(2,panels)):0;const limit=inverterStringLimit(value.inverterId,lookup.get(value.inverterId));if(panels&&!limit)throw new Error('Configure the inverter PV string limit in Master Pricing.');if(panels&&(strings>panels||strings>limit!.max))throw new Error('PV strings exceed the panel count or inverter limit.');
 const stringQty=panels?stringMaterialQuantities(strings):{};
 const split=reference.rows.some(r=>['sixkw_pv_positive','sixkw_pv_negative'].includes(r.id)&&Number(r.qty)>0);
 if(split){stringQty.sixkw_pvcable='0';for(const id of ['sixkw_pv_positive','sixkw_pv_negative']){const qty=Number(reference.rows.find(r=>r.id===id)?.qty??0);stringQty[id]=String(Math.round(qty*strings/(reference.strings??2)*100)/100)}}
 const baseline=Number(reference.rows.find(r=>r.id==='sixkw_battery')?.qty??1);
 const batteryRows=updateBatteryMaterials(reference.rows,reference.rows,baseline,batteries);
 return [...panelMaterialIds.map(id=>({id,source:'Panels' as const,quantity:suggested[id]??'0'})),...stringMaterialIds.map(id=>({id,source:'Panels' as const,quantity:stringQty[id]??'0'})),...batteryMaterialIds.map(id=>({id,source:'Batteries' as const,quantity:batteries?batteryRows.find(r=>r.id===id)?.qty??'0':'0'}))]
  .filter(x=>Number(x.quantity)>0&&!exclusions.has(x.id))
  .map(x=>({...x,componentId:reference.masterIds[x.id]??'',name:lookup.get(reference.masterIds[x.id])?.name??x.id,unit:lookup.get(reference.masterIds[x.id])?.unit??'item'}));
}
export function prebuiltLineCost(component:PrebuiltComponent|undefined,quantity:string):bigint|null {
 if(!component||component.priceCentavos===null||component.status==='Pending'||!/^\d{1,8}(?:\.\d{1,2})?$/.test(quantity))return null;
 return (BigInt(component.priceCentavos)*hundredths(quantity)+50n)/100n;
}
/** Prices are in centavos, quantities in hundredths; round each line half up. */
export function pricePrebuilt(value:PrebuiltPackage,components:PrebuiltComponent[],selectedOptional:string[]=[],references?:EquipmentReference[]){
 const selected=new Set(selectedOptional),lookup=new Map(components.map(component=>[component.id,component]));
 const lines=[{componentId:value.inverterId,quantity:'1',optional:false},...value.lines.filter(line=>!line.optional||selected.has(line.componentId))];
 const materials=references?prebuiltEquipmentMaterials(value,components,selectedOptional,references.find(r=>r.id===value.equipmentReference)):[];
 const missing:string[]=[];let direct=0n;
 for(const line of [...lines,...materials]){const item=lookup.get(line.componentId),cost=prebuiltLineCost(item,line.quantity);if(cost===null){missing.push(item?.name??line.componentId);continue;}direct+=cost;}
 const terms=commercialTerms(value.commercial);return {missing,materials,financials:commercial({direct,...terms})};
}
