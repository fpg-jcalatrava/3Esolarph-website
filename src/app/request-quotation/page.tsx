import {InquiryForm} from '@/components/inquiry-form';
import {getWebsitePackages} from '@/lib/published-catalog';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const q=await searchParams;const integer=(s:string|undefined,min:number,max:number)=>s&&/^\d+$/.test(s)&&Number(s)>=min&&Number(s)<=max?Number(s):null;
 const panels=integer(q.panels,1,10000),watts=integer(q.watts,100,1000),batteries=integer(q.batteries,0,1000);const system=panels!==null&&watts!==null&&batteries!==null?`System explored: ${panels} × ${watts} W panels; ${batteries} batteries.`:'';
 const options=await getWebsitePackages();const context=q.mode==='bill'?{mode:'bill',rate:q.rate,daytime:q.daytime,shade:q.shade}:q.mode==='appliances'?{mode:'appliances',loads:q.loads,hours:q.hours}:undefined;
 return <InquiryForm options={options} selected={q.package||''} bill={q.bill||''} system={system} context={context} published={Boolean(process.env.PUBLIC_CATALOG_URL)} estimate={q.rate&&q.daytime&&q.shade&&q.version&&q.estimateBill&&q.estimatePackage?{rate:q.rate,daytime:q.daytime,shade:q.shade,version:q.version,bill:q.estimateBill,package:q.estimatePackage}:undefined}/>;
}
