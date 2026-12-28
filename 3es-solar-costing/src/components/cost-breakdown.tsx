type BreakdownLine={key:string;id?:string;category?:string;name:string;quantity:number;unitCentavos:bigint|string|null;subtotal:bigint|string|null;priceStatus?:string};
export const itemizedGroups:Record<string,string[]>={
 'Main Equipment':['sixkw_inverter','sixkw_panel','sixkw_battery'],
 'Panel Mounting':['sixkw_rail','sixkw_splice','sixkw_foot','sixkw_mid','sixkw_end','sixkw_bond'],
 'Solar DC Materials':['sixkw_pvcable','sixkw_pv_positive','sixkw_pv_negative','sixkw_pvconn','sixkw_dc_breaker','sixkw_dc_spd','sixkw_dc_box','sixkw_pv_conduit','sixkw_pv_fittings'],
 'Battery Connections':['sixkw_battery_cable','sixkw_battery_lugs','sixkw_battery_protection'],
 'AC and Electrical Materials':['sixkw_grid_wire','sixkw_ac_line','sixkw_ac_neutral','sixkw_ground_wire','sixkw_ac_breaker','sixkw_ac_mccb','sixkw_ac_spd','sixkw_ats','sixkw_ac_conduit','sixkw_ac_fittings','sixkw_ac_box','sixkw_gutter','sixkw_din','sixkw_glands'],
 'Installation Consumables':['sixkw_fasteners','sixkw_ties','sixkw_sealant'],
 'Labor and Delivery':['sixkw_labor','sixkw_delivery']
};
const categories:Record<string,string>={Inverters:'Main Equipment',Solar_Panels:'Main Equipment',Batteries:'Main Equipment',Mounting:'Panel Mounting',Mounting_Structure:'Panel Mounting',Electrical_Protection:'Electrical Protection',Cables:'Cables and Wiring',Conduits:'Conduits',Enclosures:'Enclosures',Labor_Services:'Labor and Delivery',Installation_Accessories:'Installation Accessories'};
export function costingGroup(line:{id?:string;key:string;category?:string}){return Object.entries(itemizedGroups).find(([,ids])=>ids.includes(line.id??line.key))?.[0]??categories[line.category??'']??(line.category?.replaceAll('_',' ')||'Other Components')}
const money=(c:bigint)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(c)/100);
export function CostBreakdown({lines}:{lines:BreakdownLine[]}){
 const grouped=new Map<string,BreakdownLine[]>();
 for(const line of lines){if(line.quantity<=0)continue;const group=costingGroup(line);const entries=grouped.get(group)??[];entries.push(line);grouped.set(group,entries)}
 return <div className="cost-groups">{Array.from(grouped,([name,entries])=>{const total=entries.reduce((sum,line)=>sum+(line.subtotal===null?0n:BigInt(line.subtotal)),0n);const pending=entries.some(line=>line.subtotal===null);return <details className="cost-group" key={name}><summary><span><strong>{name}</strong><small>{entries.length} {entries.length===1?'item':'items'}</small></span><span className="group-total">{pending?`From ${money(total)} · price pending`:money(total)}</span></summary><div className="table"><table><thead><tr><th>Component</th><th>Qty</th><th>Unit cost</th><th>Subtotal</th></tr></thead><tbody>{entries.map(l=><tr key={l.key}><td>{l.name} <small>{l.priceStatus}</small></td><td>{l.quantity}</td><td>{l.unitCentavos===null?'Pending':money(BigInt(l.unitCentavos))}</td><td>{l.subtotal===null?'Pending':money(BigInt(l.subtotal))}</td></tr>)}</tbody></table></div></details>})}</div>;
}
