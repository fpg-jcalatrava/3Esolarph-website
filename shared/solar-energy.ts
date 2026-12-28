/** Average-day energy balance shared by the public and agent planners. */
export type SolarProfile={bill:number;rate:number;daytime:number;shade:number;sun:number;performance:number};
export function energyEstimate(p:SolarProfile,panels:number,watts:number,batteries:number,batteryKwh:number){
 const usage=p.bill/p.rate/30,baseline=Math.min(usage,.24),offset=Math.max(0,usage-baseline),day=offset*p.daytime/100,night=offset-day;
 const generation=panels*watts/1000*p.sun*p.performance/100*(1-p.shade/100),direct=Math.min(day,generation),remaining=Math.max(0,generation-direct);
 const capacity=batteries*batteryKwh*.9,charge=Math.min(remaining,capacity/.9,night/(.9*.9)),delivered=charge*.9*.9;
 const grid=baseline+Math.max(0,day-direct)+Math.max(0,night-delivered),bill=Math.min(p.bill,grid*30*p.rate);
 return {usage,generation,direct,delivered,bill,savings:Math.max(0,p.bill-bill)};
}
