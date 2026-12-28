import {energyEstimate} from './solar-planner';

/** Shared illustration assumptions for package sheets and proposal review. */
export const illustrativeProfile={rate:16,daytime:50,shade:10,sun:4.5,performance:85} as const;
/** Largest rounded example bill that remains near the model's continuous grid import. */
export function illustrativeBalancedBill(panels:number,batteries:number,batteryKwh:number,watts=620):number|null {
 if(!Number.isSafeInteger(panels)||panels<1||!Number.isSafeInteger(batteries)||batteries<1||!Number.isFinite(batteryKwh)||batteryKwh<=0||!Number.isFinite(watts)||watts<=0)return null;
 const daily=panels*watts/1000*illustrativeProfile.sun*illustrativeProfile.performance/100*(1-illustrativeProfile.shade/100);
 const baseline=.24*30*illustrativeProfile.rate;let low=0,high=Math.max(1000,daily*30*illustrativeProfile.rate*2);
 for(let i=0;i<48;i++){const mid=(low+high)/2;const result=energyEstimate({...illustrativeProfile,bill:mid},panels,watts,batteries,batteryKwh);if(result.bill<=baseline+0.001)low=mid;else high=mid}
 const increment=low>=1000?1000:low>=100?100:1;const bill=Math.floor(low/increment)*increment;
 return bill>baseline*2?bill:null;
}
