import {inverterStringLimit,validateInverterStrings,type PvStringConfiguration} from './inverter-strings';
import {updateBatteryMaterials} from './battery-materials';
import { balancedRows, commercial, installationLotPesos, installationUnitPesos, mounting } from './calculations';
import {calculateSixKw, sixKwStartingRows, isItemizedHybrid, catalogForInverter, type ItemizedRow} from './six-kw-itemized';
import {belowPackageMinimumConfiguration} from './package-minimum';

export type Component = { id: string; category: string; name: string; unit: string; kw?: number; type?: string; brand?: string; watts?: number; width?: number; pvStringLimit?: PvStringConfiguration };
export type Price = { id: string; price: number | null; status: string; supplier?: string; source?: string };
export type Catalog = { packageDefaults?:Record<string,Record<string,{masterId:string;qty:string}>>; components: Component[]; prices: Price[]; itemizedDefaults?: Record<string,{masterId:string;qty:string}>; itemizedDefaults8?: Record<string,{masterId:string;qty:string}>; itemizedDefaults10?: Record<string,{masterId:string;qty:string}>; itemizedDefaults10Plus?: Record<string,{masterId:string;qty:string}> };
export type InverterGroup = { componentId: string; quantity: number; batteries: number };
export type Override = { quantity?: number; unitCentavos?: bigint };
export type CostingInput = {
  groups: InverterGroup[]; panelId: string; panels: number; rows: number[]; strings: number | null;
  overrides?: Record<string, Override>;
  itemized?: ItemizedRow[];
  batteryId?:string;
  packageKey?:string;
  costModel?: 'v2.1.7' | 'six-kw-itemized' | 'eight-kw-itemized' | 'ten-kw-itemized';
  commercial?: { contingencyBps: bigint; extra: bigint; markup: {kind:'percentage';bps:bigint} | {kind:'fixed';centavos:bigint}; discount: bigint; vatBps: bigint; roundTo: bigint; minimumTotal?: bigint };
};
export type CostLine = { key: string; id: string; name: string; category: string; unit: string; autoQuantity: number; quantity: number; autoUnitCentavos: bigint | null; unitCentavos: bigint | null; subtotal: bigint | null; priceStatus: string; priceSource?: string; overridden: boolean };
const lotIds = new Set(['pvwire','conduit','acwire','enc','labor','other_acc']);
const tierCategories = new Set(['Electrical_Protection','Cables','Conduits','Enclosures','Labor_Services','Installation_Accessories']);
const batteryByBrand: Record<string,string> = { GoodWe:'battery_gw', Deye:'battery_deye_se_f16', Solis:'battery', Sungrow:'battery_sungrow_pending' };
const whole = (n:number) => Number.isSafeInteger(n) && n >= 0;
const toCentavos = (n:number):bigint => {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Master prices must be non-negative whole pesos');
  return BigInt(n) * 100n;
};

/** Calculate a preliminary project BOM from a supplied, versioned catalog. */
export function calculateProject(catalog: Catalog, input: CostingInput) {
  const selectedInverter=catalog.components.find(c=>c.id===input.groups[0]?.componentId);
  if(input.groups.length===1&&input.groups[0].quantity===1)validateInverterStrings(input.groups[0].componentId,input.strings,selectedInverter);
  const provisionalStringLimit=input.groups.length===1&&input.strings!==null&&inverterStringLimit(input.groups[0].componentId,selectedInverter)?.status==='provisional';
  if(input.costModel!=='v2.1.7'&&input.groups.length===1&&isItemizedHybrid(catalog,input.groups[0].componentId)&&input.groups[0].quantity===1){
    const selected=catalogForInverter(catalog,input.groups[0].componentId,input.packageKey);const base=sixKwStartingRows(selected,input.groups[0].componentId,input.batteryId);
    const rows=input.itemized??updateBatteryMaterials(base,base,Number(base.find(row=>row.id==='sixkw_battery')?.qty??1),input.groups[0].batteries);
    const reference=input.packageKey?catalog.packageDefaults?.[input.packageKey]:undefined;
    const below=Boolean(input.commercial?.minimumTotal&&belowPackageMinimumConfiguration(reference,input.panels,input.groups[0].batteries));
    const adjusted=below&&input.commercial?{...input,commercial:{...input.commercial,minimumTotal:0n}}:input;
    const result=calculateSixKw(selected,adjusted,rows);
    const warnings=[...result.warnings,...(below?['The package minimum is not applied because this system has fewer panels or batteries than the configured package.']:[]),...(provisionalStringLimit?['The inverter string limit is provisional and requires datasheet verification.']:[])];return {...result,warnings};
  }
  if (!input.groups.length || !whole(input.panels) || input.panels < 1 || (input.strings !== null && !whole(input.strings))) throw new Error('Invalid project configuration');
  if (input.rows.reduce((a,b)=>a+b,0) !== input.panels) throw new Error('Panel rows must add up to the panel quantity');
  const components = new Map(catalog.components.map(c=>[c.id,c]));
  const component = (id:string) => { const c=components.get(id); if(!c) throw new Error(`Unknown component: ${id}`); return c; };
  const panel=component(input.panelId);
  if (panel.category !== 'Solar_Panels' || !panel.watts || !panel.width) throw new Error('Panel wattage and width are required');
  const groups=input.groups.map(g=>{
    const c=component(g.componentId);
    if(c.category!=='Inverters'|| !c.kw || !whole(g.quantity)||g.quantity<1 || !whole(g.batteries)) throw new Error('Invalid inverter group');
    if(c.type !== 'Hybrid' && g.batteries) throw new Error('Grid-tied inverter group cannot have batteries');
    if(g.batteries && (!c.brand || !batteryByBrand[c.brand])) throw new Error('No battery budget available for this brand');
    return { ...g, component:c, kw:c.kw };
  });
  const hasHybrid=groups.some(g=>g.component.type==='Hybrid');
  const totalInverters=groups.reduce((sum,g)=>sum+g.quantity,0), batteryCount=groups.reduce((sum,g)=>sum+g.batteries,0);
  const layout=mounting(input.rows,panel.width);
  const qty:Record<string,number> = { r24:layout.rails,r48:0,foot:layout.feet,mid:layout.midClamps,end:layout.endClamps,splice:layout.splicers,mccb:batteryCount?1:0,ac:2*totalInverters,aspd:2*totalInverters,dc:input.strings??0,dspd:input.strings??0,ats:hasHybrid?1:0,pvwire:1,conduit:1,acwire:1,bw:batteryCount,enc:1,labor:1,other_acc:1,meter:0,ez:0 };
  const maxKw=Math.max(...groups.map(g=>g.kw));
  const prices=new Map<string,Price>();
  for(const p of catalog.prices) if(!prices.has(p.id)) prices.set(p.id,p);
  const lines:CostLine[]=[];
  function line(key:string,id:string,autoQuantity:number) {
    const c=component(id), legacy=components.get(`legacy_allowance_${id}`), price=prices.get(legacy?.id??id), raw=price?.price;
    let autoUnitCentavos:bigint|null = raw == null ? null : toCentavos(raw);
    if(raw != null && tierCategories.has(c.category)) {
      autoUnitCentavos = 100n * (lotIds.has(id) ? installationLotPesos(BigInt(raw),groups.map(g=>({kw:g.kw,quantity:g.quantity}))).pesos : installationUnitPesos(BigInt(raw),maxKw).pesos);
    }
    const override=input.overrides?.[key];
    const count=override?.quantity ?? autoQuantity, unit=override?.unitCentavos ?? autoUnitCentavos;
    if(!whole(count)|| (unit!==null && unit<0n)) throw new Error(`Invalid override: ${key}`);
    lines.push({key,id,name:c.name,category:c.category,unit:legacy?.unit??c.unit,autoQuantity,quantity:count,autoUnitCentavos,unitCentavos:unit,subtotal:unit===null?null:BigInt(count)*unit,priceStatus:price?.status??'Pending',priceSource:price?.source,overridden:override!==undefined});
  }
  groups.forEach((g,i)=>line(`inverter:${i}`,g.componentId,g.quantity));
  line('panels',input.panelId,input.panels);
  groups.forEach((g,i)=>{ if(g.batteries) line(`battery:${i}`,g.component.brand==='Solis'&&input.batteryId?input.batteryId:g.component.brand==='Deye'&&!components.has('battery_deye_se_f16')?'battery':batteryByBrand[g.component.brand!],g.batteries); });
  for(const c of catalog.components) if(!c.id.startsWith('legacy_allowance_')&&!['Inverters','Solar_Panels','Batteries'].includes(c.category)) line(c.id,c.id,qty[c.id]??0);
  const missing=lines.filter(l=>l.quantity>0 && l.unitCentavos===null);
  const warnings:string[]=[];
  if(provisionalStringLimit)warnings.push('The inverter string limit is provisional and requires datasheet verification.');
  if (hasHybrid && input.strings===null) warnings.push('Verified PV string count is required before confirmation.');
  if (groups.some(g=>g.kw>16)) warnings.push('Inverter capacity exceeds the published cost tiers; manual review required.');
  if (batteryCount) warnings.push('Confirm actual battery model, specifications, warranty and BMS compatibility. Same brand does not establish compatibility.');
  if (missing.length) warnings.push('One or more required component prices are pending.');
  const direct=lines.reduce((s,l)=>s+(l.subtotal??0n),0n);
  const terms=input.commercial??{contingencyBps:0n,extra:0n,markup:{kind:'percentage' as const,bps:2500n},discount:0n,vatBps:0n,roundTo:500000n};
  // Technical and compatibility approvals are not yet implemented; never imply readiness to issue a quotation.
  return { lines, layout, totalInverters, batteryCount, pvWatts:input.panels*panel.watts, missing, warnings, confirmable:false, financials:commercial({direct,...terms}) };
}
export { balancedRows };
