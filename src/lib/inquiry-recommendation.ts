import {z} from 'zod';
import {energyEstimate} from '../../shared/solar-energy';
import {recommendNearestPackage} from './custom-solar';
import {parseApplianceQuery,recommendForAppliances} from './appliances';
import {ESTIMATOR_ASSUMPTIONS} from './solar';
import type {WebsitePackage} from './published-catalog';

const billProfile=z.object({bill:z.coerce.number().min(1).max(1000000),rate:z.coerce.number().min(1).max(100),daytime:z.coerce.number().refine(n=>[20,25,50,70,75].includes(n)),shade:z.coerce.number().refine(n=>[0,10,30].includes(n))});
export function inquiryRecommendation(values:Record<string,string|undefined>,packages:WebsitePackage[],published:boolean){
 if(values.mode==='appliances'){
  const parsed=parseApplianceQuery(values.loads,values.hours);if(!parsed.loads||!parsed.hours)return null;
  return recommendForAppliances(parsed.loads,Number(parsed.hours),packages,published?{peakSunHours:4.5,performanceRatio:0.85}:ESTIMATOR_ASSUMPTIONS)?.selected??null;
 }
 if(values.mode!=='bill')return null;
 const parsed=billProfile.safeParse(values);if(!parsed.success)return null;const p=parsed.data;
 if(!published)return recommendNearestPackage({bill:p.bill,rate:p.rate,daytimePercent:p.daytime,shadingPercent:p.shade},packages)?.pkg??null;
 if(![25,50,75].includes(p.daytime))return null;
 return packages.flatMap(pkg=>{const capacity=pkg.battery_kwh??0;if(pkg.batteries>0&&capacity<=0)return [];const e=energyEstimate({bill:p.bill,rate:p.rate,daytime:p.daytime,shade:p.shade,sun:4.5,performance:85},pkg.panels,pkg.panel_watts,pkg.batteries,capacity);return [{pkg,cost:pkg.price_centavos/100+e.bill*120}]}).sort((a,b)=>a.cost-b.cost||a.pkg.price_centavos-b.pkg.price_centavos)[0]?.pkg??null;
}
