import 'server-only';

type Equipment={key:string;name:string;quantity:number};
/** Agent summary accepts only equipment descriptions and the customer-facing price. */
export function AgentPackageDetails({inverters,batteries,batteryCount,panels,pvWatts,strings,total,pending}:{inverters:Equipment[];batteries:Equipment[];batteryCount:number;panels:number;pvWatts?:number;strings:number|null;total:string;pending:boolean}){
 const price=new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(total)/100);
 const watts=panels>0&&typeof pvWatts==='number'&&Number.isFinite(pvWatts)&&pvWatts>0?pvWatts/panels:null;
 const unit=(n:number)=>`${n} ${n===1?'unit':'units'}`;
 const format=(n:number)=>new Intl.NumberFormat('en-PH',{maximumFractionDigits:2}).format(n);
 return <div className="estimate-overview agent-review-summary" aria-label="System and selling price"><div className="equipment-summary"><p className="eyebrow">YOUR SYSTEM</p><div><small>INVERTER</small>{inverters.length?inverters.map(line=><span key={line.key}><strong>{line.name}</strong><span>{unit(line.quantity)}</span></span>):<span>Not recorded</span>}</div><div><small>BATTERY</small>{batteryCount===0?<span>No battery selected</span>:batteries.length?batteries.map(line=><span key={line.key}><strong>{line.name}</strong><span>{unit(line.quantity)}</span></span>):<span>Battery details not recorded · {unit(batteryCount)}</span>}</div><div><small>SOLAR PANELS</small><strong>{panels}{watts!==null?` × ${format(watts)} W`: ' panels'}</strong><span>{watts!==null?`${format(pvWatts!/1000)} kWp total`: 'Panel capacity not recorded'}{strings!==null?` · ${strings} ${strings===1?'PV string':'PV strings'}`:''}</span></div></div><div className="estimate-hero"><p className="eyebrow">ESTIMATED SELLING PRICE</p><p className="summary">{pending?'Incomplete — prices pending':price}</p><p>Preliminary system estimate</p></div></div>;
}
