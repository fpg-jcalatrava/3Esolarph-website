'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {updateComponentDetails} from '../app/pricing/actions';
import {componentCategories,structuredComponentCategories} from '../lib/component-entry';
import {pricingCategoryLabels} from '../lib/pricing-categories';
import {PvStringFields} from './pv-string-fields';
import type {PvStringConfiguration} from '../lib/inverter-strings';
import {notifySave} from './save-notification';

type Specs={kw:number|null;type:string;ah:number|null;voltage:number|null;watts:number|null;width:number|null};
type Props={id:string;name:string;componentName:string;category:string;model:string;brand:string|null;categoryLocked:boolean;unit?:string;pvStringLimit?:PvStringConfiguration;specs?:Specs;pesos?:number|null;status?:string;source?:string;priceVersion?:string};
export function ComponentDetailsForm({id,name,componentName,category,model,brand,categoryLocked,unit,specs,pvStringLimit,pesos=null,status='Pending',source='',priceVersion=''}:Props){
 const [saving,setSaving]=useState(false),[modelValue,setModelValue]=useState(model);
 const router=useRouter();
 const equipment=['Inverters','Batteries'].includes(category);
 const structured=structuredComponentCategories.some(value=>value===category);
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(saving)return;const data=new FormData(event.currentTarget);setSaving(true);try{await updateComponentDetails(data);notifySave(`${name} saved.`);router.refresh();}catch(error){const message=error instanceof Error?error.message:'';notifySave(message.includes('unit is used')||message.includes('Price changed')?message:`Could not save ${name}. Check the values and package references.`,'error');}finally{setSaving(false);}}
 return <form className="component-editor" onSubmit={submit} aria-busy={saving}>
  <input type="hidden" name="id" value={id}/><input type="hidden" name="priceVersion" value={priceVersion}/>
  <section className="component-editor-section"><div className="component-editor-heading"><h3>Component Details</h3><p>Identify the component in your master list.</p></div><div className="component-editor-grid">
   <label>Category<select name="category" defaultValue={category} aria-label={`${name} category`}>{componentCategories.filter(value=>value===category||(!categoryLocked&&!structured&&!structuredComponentCategories.some(c=>c===value))).map(value=><option key={value} value={value}>{pricingCategoryLabels[value]??value.replaceAll('_',' ')}</option>)}</select></label>
   {unit&&<label>Unit<select name="unit" defaultValue={unit} aria-label={`${name} unit`}>{!['piece','meter','set','pair','lot','roll'].includes(unit)&&<option value={unit}>{unit}</option>}{[['piece','Per piece'],['meter','Per meter'],['set','Per set'],['pair','Per pair'],['lot','Per lot'],['roll','Per roll']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
   <label>Brand{equipment?'':' (optional)'}<input name="brand" defaultValue={brand??''} maxLength={80} required={equipment} aria-label={`${name} brand`} placeholder="Add a brand"/></label>
   <label>Model (optional)<input name="model" value={modelValue} onChange={e=>setModelValue(e.target.value)} maxLength={100} aria-label={`${name} model`} placeholder="Add a model"/></label>
   <label className="component-editor-name">Component Name{equipment&&modelValue.trim()?' (optional)':''}<input name="componentName" defaultValue={equipment&&componentName===model?'':componentName} minLength={2} maxLength={120} required={!equipment||!modelValue.trim()} aria-label={`${name} component name`} placeholder={equipment?'Optional when model is provided':'Component name'}/></label>
  </div></section>
  {structured&&<section className="component-editor-section"><div className="component-editor-heading"><h3>Technical Specifications</h3><p>Maintain the specifications used in system calculations.</p></div><div className="component-editor-grid">
   {category==='Inverters'&&<><label>Inverter Capacity (kW)<input name="kw" type="number" min="0.01" max="1000" step="0.01" defaultValue={specs?.kw??''}/></label><label>Inverter Type<select name="type" defaultValue={specs?.type??''}><option value="">Not specified</option><option value="Hybrid">Hybrid</option><option value="Grid-tied">Grid-tied</option></select></label></>}
   {category==='Batteries'&&<><label>Battery Capacity (Ah)<input name="ah" type="number" min="0.01" max="10000" step="0.01" defaultValue={specs?.ah??''}/></label><label>Nominal Voltage (V)<input name="voltage" type="number" min="0.01" max="2000" step="0.01" defaultValue={specs?.voltage??''}/></label></>}
   {category==='Solar_Panels'&&<><label>Panel Power (W)<input name="watts" type="number" min="1" max="10000" step="1" defaultValue={specs?.watts??''}/></label><label>Panel Width (mm)<input name="width" type="number" min="1" max="10000" step="1" defaultValue={specs?.width??''}/></label></>}
  </div></section>}
  {category==='Inverters'&&<section className="component-editor-section"><div className="component-editor-heading"><h3>PV String Configuration</h3><p>Set a provisional limit now and confirm it against the datasheet when available.</p></div><div className="component-editor-grid"><PvStringFields value={pvStringLimit}/></div></section>}
  <section className="component-editor-section"><div className="component-editor-heading"><h3>Pricing</h3><p>Maintain the cost and its source for future estimates.</p></div><div className="component-editor-grid component-editor-pricing">
   <label>Unit Cost (₱)<input name="pesos" type="number" min="0" max="100000000" step="0.01" defaultValue={pesos??0} aria-label={`${name} price in pesos`} required/></label>
   <label>Price Status<select name="status" defaultValue={status} aria-label={`${name} price status`}><option>Default</option><option>Estimated</option><option>Pending</option></select></label>
   <label>Supplier or Source<input name="source" defaultValue={source} placeholder="Add a source" aria-label={`${name} price source`} maxLength={300}/></label>
  </div></section>
  <div className="component-editor-actions"><button disabled={saving}>{saving?'Saving…':'Save Changes'}</button></div>
 </form>;
}
