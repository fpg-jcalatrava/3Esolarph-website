'use client';
import {itemizedGroups} from './cost-breakdown';
import {pricingCategory,comparePricingCategories} from '../lib/pricing-categories';
import {prebuiltCategoryLabel} from '../lib/prebuilt-categories';
import {prebuiltEquipmentMaterials,prebuiltLineCost,type EquipmentReference,type PrebuiltComponent,type PrebuiltPackage} from '../lib/prebuilt-package';

type Row={key:string;name:string;quantity:string;unit:string;unitCost:bigint|null;cost:bigint|null;included:boolean;materialId?:string;group:string;category:string};
const money=(n:bigint)=>`${new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:0}).format(n/100n)}.${String(n%100n).padStart(2,'0')}`;
const category=(component:PrebuiltComponent|undefined)=>component?pricingCategory(component.id,component.category):'Other_Components';
const labels:Record<string,string>={sixkw_pv_positive:'PV Positive Conductor',sixkw_pv_negative:'PV Negative Conductor',sixkw_pvcable:'PV Cable'};
export function PrebuiltCostBreakdown({draft,components,selected,references,onToggle}:{draft:PrebuiltPackage;components:PrebuiltComponent[];selected:string[];references:EquipmentReference[];onToggle:(id:string,included:boolean)=>void}){
 const lookup=new Map(components.map(c=>[c.id,c])), chosen=new Set(selected),rows:Row[]=[];
 const add=(key:string,componentId:string,quantity:string,group:string,subgroup:string,included=true,materialId?:string)=>{
  const component=lookup.get(componentId),cost=prebuiltLineCost(component,quantity),unitCost=component&&component.priceCentavos!==null&&component.status!=='Pending'?BigInt(component.priceCentavos):null;
  const componentName=component?.brand&&!component.name.toLocaleLowerCase().includes(component.brand.toLocaleLowerCase())?`${component.brand} · ${component.name}`:component?.name??'Component not configured';
  const name=materialId&&labels[materialId]?`${labels[materialId]} — ${componentName}`:componentName;
  rows.push({key,name,quantity,unit:component?.unit??'item',unitCost,cost,included,materialId,group,category:subgroup});
 };
 if(draft.inverterId)add('inverter',draft.inverterId,'1','Base Package','Inverters');
 for(const line of draft.lines){if(line.optional&&!chosen.has(line.componentId))continue;const component=lookup.get(line.componentId);const group=component?.category==='Solar_Panels'?'Solar Panels':component?.category==='Batteries'?'Batteries':'Base Package';add(line.componentId,line.componentId,line.quantity,group,group==='Base Package'?category(component):'Equipment');}
 let problem='';try{
  const reference=references.find(r=>r.id===draft.equipmentReference),excluded=new Set(draft.excludedMaterials??[]);
  for(const item of prebuiltEquipmentMaterials({...draft,excludedMaterials:[]},components,selected,reference)){
   const group=item.source==='Panels'?'Solar Panels':'Batteries';
   const subgroup=Object.entries(itemizedGroups).find(([,ids])=>ids.includes(item.id))?.[0]??'Additional Materials';
   add(item.id,item.componentId,item.quantity,group,subgroup,!excluded.has(item.id),item.id);
  }
 }catch(error){problem=error instanceof Error?error.message:'Check the equipment materials.'}
 if(!rows.length&&!problem)return <p className="prebuilt-empty">Add an inverter or select equipment to see the breakdown.</p>;
 const groups=['Base Package','Solar Panels','Batteries'];
 return <>{problem&&<p className="prebuilt-warning" role="alert">{problem}</p>}<div className="cost-groups prebuilt-cost-groups">{groups.map(group=>{
  const entries=rows.filter(r=>r.group===group);if(!entries.length)return null;
  const active=entries.filter(r=>r.included),total=active.reduce((n,r)=>n+(r.cost??0n),0n),pending=active.some(r=>r.cost===null);
  const subgroups=[...new Set(entries.map(r=>r.category))];if(group==='Base Package')subgroups.sort(comparePricingCategories);
  return <details className="cost-group prebuilt-cost-group" open key={group}><summary><span><strong>{group}</strong><small>{active.length} included {active.length===1?'item':'items'}</small></span><span className="group-total">{pending?`From ${money(total)} · price pending`:money(total)}</span></summary><div className="prebuilt-cost-content">{subgroups.map(name=>{
   const subgroup=entries.filter(r=>r.category===name),included=subgroup.filter(r=>r.included),subtotal=included.reduce((n,r)=>n+(r.cost??0n),0n),pendingSubtotal=included.some(r=>r.cost===null);
   return <details className="prebuilt-cost-subgroup" key={name}><summary className="prebuilt-cost-subheading"><strong>{group==='Base Package'?prebuiltCategoryLabel(name):name}</strong><span>{pendingSubtotal?`From ${money(subtotal)} · pending`:money(subtotal)}</span></summary><div className="table"><table><thead><tr><th>Component</th><th>Quantity</th><th>Unit Cost</th><th>Subtotal</th></tr></thead><tbody>{subgroup.map(item=><tr className={item.included?'':'prebuilt-cost-excluded'} key={item.key}><td>{item.materialId?<label className="prebuilt-material-toggle"><input type="checkbox" checked={item.included} onChange={e=>onToggle(item.materialId!,e.target.checked)}/><span>{item.name}{!item.included&&<small>Excluded from estimate</small>}</span></label>:<strong>{item.name}</strong>}</td><td>{item.quantity} {item.unit}</td><td>{item.unitCost===null?'Pending':money(item.unitCost)}</td><td>{!item.included?'Excluded':item.cost===null?'Pending':money(item.cost)}</td></tr>)}</tbody></table></div></details>;
  })}</div></details>;
 })}</div><p className="prebuilt-footnote">These are direct costs before contingency, markup, VAT and other commercial settings. Uncheck additional materials already included in the base package.</p></>;
}
