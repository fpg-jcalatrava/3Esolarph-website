import {energyEstimate} from './solar-planner';
import {illustrativeBalancedBill,illustrativeProfile} from './package-bill-target';

export type ProposalSolarEstimate={bill:number;rate:number;daytime:number;shade:number;sun:number;performance:number;estimatedBill:number;monthlySavings:number;dailyGeneration:number;illustrative?:boolean};

/** Catalog or stored battery capacity used by Review Proposal and the customer PDF. */
export function batteryCapacityKwh(details:unknown):number{
 const record=details&&typeof details==='object'&&!Array.isArray(details)?details as {nominalKwh?:unknown;ah?:unknown;voltage?:unknown}:{};
 const nominal=Number(record.nominalKwh);if(Number.isFinite(nominal)&&nominal>0)return nominal;
 const ah=Number(record.ah),voltage=Number(record.voltage);
 return Number.isFinite(ah)&&ah>0&&Number.isFinite(voltage)&&voltage>0?ah*voltage/1000:0;
}

/** Same labelled example Review Proposal shows when no Solar Planner bill was saved. */
export function illustrativeSolarEstimate(pvWatts:number|undefined,batteryCount:number,batteryKwh:number|undefined):ProposalSolarEstimate|null{
 if(typeof pvWatts!=='number'||!Number.isFinite(pvWatts)||pvWatts<=0)return null;
 if(!Number.isInteger(batteryCount)||batteryCount<1)return null;
 if(typeof batteryKwh!=='number'||!Number.isFinite(batteryKwh)||batteryKwh<=0)return null;
 const bill=illustrativeBalancedBill(1,batteryCount,batteryKwh,pvWatts);
 if(bill===null)return null;
 const result=energyEstimate({...illustrativeProfile,bill},1,pvWatts,batteryCount,batteryKwh);
 return {bill,...illustrativeProfile,estimatedBill:result.bill,monthlySavings:result.savings,dailyGeneration:result.generation,illustrative:true};
}
