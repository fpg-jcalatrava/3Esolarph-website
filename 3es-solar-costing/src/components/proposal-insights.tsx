import 'server-only';
import {energyEstimate} from '../lib/solar-planner';
import {illustrativeBalancedBill,illustrativeProfile} from '../lib/package-bill-target';

type Estimate={bill?:unknown;daytime?:unknown;estimatedBill?:unknown;monthlySavings?:unknown;dailyGeneration?:unknown};
const finite=(value:unknown):number|null=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
const pesos=(value:number)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:0}).format(value);
/** Uses a saved customer estimate or an explicitly labelled example, without internal costs. */
export function ProposalInsights({estimate,totalCentavos,pending,pvWatts,batteryCount,batteryKwh}:{estimate:unknown;totalCentavos:string;pending:boolean;pvWatts?:number;batteryCount:number;batteryKwh?:number}){
 const raw=estimate&&typeof estimate==='object'&&!Array.isArray(estimate)?estimate as Estimate:null;
 const saved=raw&&finite(raw.bill)!==null&&finite(raw.bill)!==0?raw:null;
 const canExample=!saved&&typeof pvWatts==='number'&&Number.isFinite(pvWatts)&&pvWatts>0&&Number.isInteger(batteryCount)&&batteryCount>=0&&(batteryCount===0||(typeof batteryKwh==='number'&&Number.isFinite(batteryKwh)&&batteryKwh>0));
 let example:Estimate|null=null;
 if(canExample){
  const bill=illustrativeBalancedBill(1,batteryCount,batteryKwh??0,pvWatts);
  if(bill!==null){const result=energyEstimate({...illustrativeProfile,bill},1,pvWatts,batteryCount,batteryKwh??0);example={bill,daytime:illustrativeProfile.daytime,estimatedBill:result.bill,monthlySavings:result.savings,dailyGeneration:result.generation}}
 }
 const data=saved??example;
 const bill=finite(data?.bill),after=finite(data?.estimatedBill),savings=finite(data?.monthlySavings),generation=finite(data?.dailyGeneration),daytime=finite(data?.daytime);
 const total=Number(totalCentavos)/100;
 const available=bill!==null&&bill>0&&after!==null&&savings!==null&&after<=bill&&savings<=bill&&Math.abs((bill-after)-savings)<0.05;
 const payback=available&&!pending&&savings>0&&Number.isFinite(total)&&total>0?total/(savings*12):null;
 const profile=daytime===50?'Balanced User':daytime===25?'Night Time User':daytime===75?'Day Time User':null;
 const isExample=Boolean(example&&available);
 return <section className="proposal-insights" aria-labelledby="proposal-insights-heading"><div className="proposal-insights-heading"><div><p className="eyebrow">UNDERSTAND THE BENEFITS</p><h2 id="proposal-insights-heading">Estimated Savings and Payback</h2><p>{available?(isExample?'Illustrative example chosen to keep the modeled bill after solar low; this is not the customer’s actual bill.':'Based on the customer’s saved electricity use and the proposed system.'):canExample?'A near-minimum-bill example is not available with this system and balanced usage. Use Solar Planner with the customer’s bill for a tailored estimate.':'An estimate requires the system’s panel and battery capacity, or a saved electricity bill from Solar Planner.'}</p></div><span className="proposal-insights-icon" aria-hidden="true">↗</span></div>{available&&<><div className="proposal-insights-grid"><div><span>{isExample?'Example Monthly Bill':'Current Monthly Bill'}</span><strong>{pesos(bill)}</strong></div><div><span>Estimated Bill After Solar</span><strong>{pesos(after)}</strong></div><div><span>Estimated Monthly Savings</span><strong>{pesos(savings)}</strong></div><div><span>Estimated Payback</span><strong>{payback!==null?`${payback.toFixed(1)} years`:'Not available'}</strong></div></div><p className="proposal-insights-note">{profile?`${profile} · `:''}{generation!==null?`Estimated solar generation: ${generation.toFixed(1)} kWh per day. `:''}{isExample?'Example assumes ₱16/kWh, 4.5 peak sun hours, 85% system performance and 10% shade. Fixed utility charges and inverter clipping are excluded; the remaining bill is not a guaranteed minimum. Example bills differ by system; compare packages using the same customer bill. ':''}Estimates use an average day; actual savings and payback vary with electricity use, weather and utility charges. Payback excludes maintenance, battery replacement, system degradation, financing or electricity rate changes.</p></>}</section>;
}
