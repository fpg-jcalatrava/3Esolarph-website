import {WorkspaceHeader} from '../../components/workspace-header';
import {redirect} from 'next/navigation';
import {authenticated} from '../../server/auth';
import {db} from '../../server/db';
import {PricingList} from '../../components/pricing-list';
import {masterId} from '../../lib/itemized-master';
import {pricingCategory} from '../../lib/pricing-categories';
import {inverterStringLimit} from '../../lib/inverter-strings';
import {componentRecordLabel} from '../../lib/component-label';
import {isRetiredMasterItem} from '../../lib/legacy-master-items';

export const dynamic='force-dynamic';
export default async function Pricing(){
 if(!await authenticated())redirect('/login');
 const components=await db.component.findMany({orderBy:{name:'asc'},include:{prices:{where:{supersededAt:null},orderBy:{effectiveAt:'desc'},take:1}}});
 const items=components.filter(c=>!isRetiredMasterItem(c.id)&&masterId(c.id)===c.id&&!['inv5','inv7','inv8','inv9','deye_ref_6kw','sixkw_battery','battery_offer_dyness_powerbrick_sc_314','battery_offer_pylontech_314'].includes(c.id)).map(c=>{const p=c.prices[0];const details=c.details&&typeof c.details==='object'&&!Array.isArray(c.details)?c.details:{};const category=pricingCategory(c.id,c.category);const brand=c.brand?.trim()||((typeof details.brand==='string'&&details.brand.trim())?details.brand.trim():null);return{id:c.id,rawName:c.name,name:c.id==='enc'?`${c.name} — legacy allowance`:componentRecordLabel({...c,brand}),category,storedCategory:c.category,categoryLocked:category!==c.category,model:typeof details.model==='string'?details.model:'',brand,unit:c.unit,pvStringLimit:c.category==='Inverters'?(()=>{const configured=details.pvStringLimit as import('../../lib/inverter-strings').PvStringConfiguration|undefined;if(configured!==undefined)return configured;const existing=inverterStringLimit(c.id);return existing?{max:existing.max,status:existing.status,source:existing.source}:undefined;})():undefined,specs:{kw:typeof details.kw==='number'?details.kw:null,type:typeof details.type==='string'?details.type:'',ah:typeof details.ah==='number'?details.ah:null,voltage:typeof details.voltage==='number'?details.voltage:null,watts:typeof details.watts==='number'?details.watts:null,width:typeof details.width==='number'?details.width:null},priceVersion:p?.id??'',pesos:p?.amountCentavos==null?null:Number(p.amountCentavos)/100,status:['Default','Estimated','Pending'].includes(p?.status??'')?p!.status:'Pending',source:p?.source??''}});
 return <main className="workspace pricing-workspace"><WorkspaceHeader/><div className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE / REFERENCE DATA</p><h1>Master Pricing</h1><p>Manage the component costs used in new project estimates.</p></div><span className="heading-badge">● &nbsp; INTERNAL WORKSPACE</span></div><div className="pricing-intro"><span>✳</span><p><strong>Your Price Reference</strong><br/>Updates apply to new estimates. Saved projects retain their original costs.</p></div><PricingList items={items}/></main>;
}
