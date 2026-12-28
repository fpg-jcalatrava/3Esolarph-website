import 'server-only';
import {packageDisplayName} from '../lib/package-match';
import {CostBreakdown} from './cost-breakdown';

type Line={key:string;id?:string;category?:string;name:string;quantity:number;unitCentavos:string|null;subtotal:string|null;priceStatus?:string};
type Financials={direct?:string;contingency?:string;adjusted?:string;markupAmount?:string;raw?:string;roundingAdjustment?:string;minimumAdjustment?:string;selling?:string;vat?:string;total:string;profit?:string};
type CostingSnapshot={input:{packageKey?:string;commercial?:{extra?:string;discount?:string}};calculation:{lines?:Line[];missing:unknown[];financials:Financials}};
const money=(value:string)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(value)/100);
/** Administrator-only presentation. Call only after authorizing the current user. */
export function ReviewCostingDetails({snapshot,revision}:{snapshot:CostingSnapshot;revision:number}){
 const f=snapshot.calculation.financials;
 const values:[string,string|undefined][]=[['Direct cost',f.direct],['Contingency',f.contingency],['Additional costs',snapshot.input.commercial?.extra],['Adjusted cost',f.adjusted],['Markup',f.markupAmount],['Discount',snapshot.input.commercial?.discount],['Price before rounding',f.raw],['Rounding adjustment',f.roundingAdjustment],['Package minimum adjustment',f.minimumAdjustment],['Selling price before VAT',f.selling],['VAT',f.vat],['Total selling price',f.total],['Gross profit',f.profit]];
 const lines=snapshot.calculation.lines??[];
 return <div className="review-costing-details"><div className="review-costing-heading"><div><p className="eyebrow">INTERNAL COSTING / REVISION {revision}</p><h2>Package Costing Details</h2><p>{snapshot.input.packageKey?`${packageDisplayName(snapshot.input.packageKey)} package · `:''}Saved costs for this revision</p></div><div className="review-costing-total"><span>Estimated Selling Price</span><strong>{snapshot.calculation.missing.length?'Incomplete — prices pending':money(f.total)}</strong></div></div><div className="review-costing-financials"><h3>Full Cost Breakdown</h3><div className="financial-rows">{values.filter(([,value])=>value!==undefined).map(([label,value])=><div key={label}><span>{label}</span><strong>{money(value!)}</strong></div>)}</div></div><details className="cost-details breakdown-details" open><summary>Itemized Materials and Services <small>View component quantities, unit costs and group subtotals</small></summary>{lines.length?<CostBreakdown lines={lines}/>:<p>No itemized costs were recorded for this revision.</p>}</details></div>;
}
