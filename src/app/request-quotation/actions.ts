'use server';
import db from '../../lib/db';
import {z} from 'zod';
import {randomBytes} from 'node:crypto';
import {getWebsitePackages} from '../../lib/published-catalog';
import {deliverPendingInquiries} from '../../lib/inquiry-delivery';
import {energyEstimate} from '../../../shared/solar-energy';
import {allowInquiry} from '../../lib/inquiry-rate-limit';
import {headers} from 'next/headers';
import {inquiryRecommendation} from '../../lib/inquiry-recommendation';
import {daytimeForProfile} from '../../lib/energy-profile';
const schema=z.object({name:z.string().trim().min(2).max(100),email:z.string().trim().email().max(200),phone:z.string().regex(/^(?:\+?63|0)9\d{9}$/),address:z.string().trim().min(5).max(300),city:z.string().trim().min(2).max(100),province:z.string().trim().min(2).max(100),property:z.enum(['Residential','Commercial','Other']),bill:z.string().max(20),message:z.string().max(3000),package:z.string().max(100),energyProfile:z.enum(['','balanced','daytime','nighttime']),consent:z.literal('on')});
const profile=z.object({bill:z.coerce.number().min(1).max(1000000),rate:z.coerce.number().min(1).max(100),daytime:z.coerce.number().refine(v=>[25,50,75].includes(v)),shade:z.coerce.number().refine(v=>[0,10,30].includes(v)),version:z.string().uuid()});
export async function submitInquiry(_:unknown,form:FormData){
 if(form.get('website'))return {error:'Unable to submit request.'};
 const ip=process.env.INQUIRY_TRUST_PROXY==='1'?(await headers()).get('x-real-ip')?.slice(0,80):undefined;if(!allowInquiry(ip||'shared'))return {error:'Too many requests. Please try again later or contact us directly.'};
 const data=Object.fromEntries(['name','email','phone','address','city','province','property','bill','message','package','energyProfile','consent'].map(k=>[k,String(form.get(k)||'')]));data.phone=data.phone.replace(/[\s()-]/g,'');const result=schema.safeParse(data);if(!result.success)return {error:'Please check all required fields, including a valid Philippine mobile number and privacy consent.'};
 const d=result.data,allowed=await getWebsitePackages(),offer=allowed.find(p=>p.slug===d.package);if(d.package&&!offer)return {error:'That package is no longer available. Please choose another package.'};
 const mode=String(form.get('recommendation_mode')||'');const selectedDaytime=d.energyProfile?daytimeForProfile(d.energyProfile):Number(form.get('recommendation_daytime'));const recommendation=(mode==='bill'&&Number(form.get('recommendation_originalBill'))!==Number(d.bill))?null:inquiryRecommendation({mode,bill:d.bill,rate:String(form.get('recommendation_rate')||''),daytime:String(selectedDaytime),shade:String(form.get('recommendation_shade')||''),loads:String(form.get('recommendation_loads')||''),hours:String(form.get('recommendation_hours')||'')},allowed,Boolean(process.env.PUBLIC_CATALOG_URL));
 let estimate:null|Record<string,number|string>=null;
 if(form.get('estimateVersion')&&Number(form.get('estimateBill'))===Number(d.bill)&&(!d.energyProfile||Number(form.get('estimateDaytime'))===selectedDaytime)){const parsed=profile.safeParse({bill:d.bill,rate:form.get('estimateRate'),daytime:form.get('estimateDaytime'),shade:form.get('estimateShade'),version:form.get('estimateVersion')});const estimatedOffer=allowed.find(p=>p.slug===form.get('estimatePackage'));if(!parsed.success||!estimatedOffer||estimatedOffer.catalog_revision!==parsed.data.version)return {error:'The package or estimate changed. Please return to the solar planner and calculate again.'};const p=parsed.data,energy=energyEstimate({bill:p.bill,rate:p.rate,daytime:p.daytime,shade:p.shade,sun:4.5,performance:85},estimatedOffer.panels,estimatedOffer.panel_watts,estimatedOffer.batteries,estimatedOffer.battery_kwh??0);estimate={bill:p.bill,rate:p.rate,daytime:p.daytime,shade:p.shade,estimatedBill:energy.bill,monthlySavings:energy.savings,model:'average-day-v1',packageSlug:estimatedOffer.slug};}
 const legacy=db.prepare('SELECT id FROM solar_packages WHERE slug=? AND published=1').get(d.package) as {id:number}|undefined;const reference='3ES-'+randomBytes(5).toString('hex').toUpperCase();
 const snapshot=offer?{slug:offer.slug,name:offer.name,priceCentavos:offer.price_centavos,inverterKw:offer.inverter_kw,panels:offer.panels,panelWatts:offer.panel_watts,batteries:offer.batteries,batteryKwh:offer.battery_kwh??(offer.battery_ah?offer.battery_ah*51.2/1000:null),catalogRevision:offer.catalog_revision??null}:null;
 const recommendedPackage=recommendation?{slug:recommendation.slug,name:recommendation.name}:null;
 const payload={reference,name:d.name,email:d.email,phone:d.phone,address:d.address,city:d.city,province:d.province,property:d.property,monthlyBill:d.bill,energyProfile:d.energyProfile||null,message:d.message,package:snapshot,recommendedPackage,estimate,consentedAt:new Date().toISOString()};
 db.transaction(()=>{db.prepare('INSERT INTO inquiries (reference,name,email,phone,address,city,province,property_type,monthly_bill,package_id,message) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(reference,d.name,d.email,d.phone,d.address,d.city,d.province,d.property,d.bill,legacy?.id||null,d.message);db.prepare('INSERT INTO inquiry_outbox (reference,payload_json) VALUES (?,?)').run(reference,JSON.stringify(payload))})();
 try{await deliverPendingInquiries(3)}catch{console.error('Inquiry saved but delivery remains pending.')}return {success:reference};
}
