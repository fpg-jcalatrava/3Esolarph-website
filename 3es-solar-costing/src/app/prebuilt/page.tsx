import {redirect} from 'next/navigation';
import {authenticated} from '../../server/auth';
import {db} from '../../server/db';
import {WorkspaceHeader} from '../../components/workspace-header';
import {PrebuiltBuilder} from '../../components/prebuilt-builder';
import {prebuiltSchema,type PrebuiltComponent} from '../../lib/prebuilt-package';
import {componentRecordLabel} from '../../lib/component-label';
import {getCatalog} from '../../server/catalog';
import {masterId} from '../../lib/itemized-master';
import {sixKwReference} from '../../lib/six-kw-reference';
import type {EquipmentReference} from '../../lib/prebuilt-package';

export const dynamic='force-dynamic';
export default async function PrebuiltPage(){
 if(!await authenticated())redirect('/login');
 const [components,templates,catalog,layouts]=await Promise.all([db.component.findMany({orderBy:{name:'asc'},include:{prices:{where:{supersededAt:null},orderBy:{effectiveAt:'desc'},take:1}}}),db.packageTemplate.findMany({where:{id:{startsWith:'prebuilt_'}},orderBy:{updatedAt:'desc'}}),getCatalog(),db.packageTemplate.findMany({where:{id:{startsWith:'layout_'}}})]);
 const options:PrebuiltComponent[]=components.map(c=>{const d=c.details&&typeof c.details==='object'&&!Array.isArray(c.details)?c.details:{};const price=c.prices[0];return {id:c.id,name:componentRecordLabel(c),category:c.category,unit:c.unit,priceCentavos:price?.amountCentavos==null?null:price.amountCentavos.toString(),status:price?.status??'Pending',...(typeof d.kw==='number'?{kw:d.kw}:{}),...(d.pvStringLimit!==undefined?{pvStringLimit:d.pvStringLimit as unknown as import('../../lib/inverter-strings').PvStringConfiguration}:{}),...(c.brand?{brand:c.brand}:{})};});
 const references:EquipmentReference[]=Object.entries(catalog.packageDefaults??{}).map(([id,defaults])=>({id,label:`${id.replace('plus','')} kW${id.endsWith('plus')?'+':''}`,strings:Number((layouts.find(x=>x.id===`layout_${id}kw`)?.data as {strings?:number}|undefined)?.strings??2),rows:sixKwReference.map(spec=>({id:spec.id,qty:defaults[spec.id]?.qty??spec.qty,price:''})),masterIds:Object.fromEntries(sixKwReference.map(spec=>[spec.id,defaults[spec.id]?.masterId??masterId(spec.id)]))}));
 const packages=templates.flatMap(t=>{const parsed=prebuiltSchema.safeParse(t.data);return parsed.success?[{id:t.id,data:parsed.data}]:[]});
 return <main className="workspace"><WorkspaceHeader/><div className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE / CONFIGURATION</p><h1>Pre-Built Packages</h1><p>Configure assembled packages using shared master prices.</p></div></div><PrebuiltBuilder components={options} initialPackages={packages} references={references}/></main>;
}
