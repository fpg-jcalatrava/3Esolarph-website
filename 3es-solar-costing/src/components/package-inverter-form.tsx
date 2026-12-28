'use client';
import {useState,type FormEvent} from 'react';
import {groupByBrand} from '../lib/component-brands';
import {updatePackageInverter} from '../app/itemized/actions';
import {notifySave} from './save-notification';
export function PackageInverterForm({size,current,options}:{size:string;current:string;options:{id:string;name:string;brand?:string|null}[]}){
 const [busy,setBusy]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);try{await updatePackageInverter(new FormData(event.currentTarget));notifySave('Default inverter saved.')}catch{notifySave('Could not save the inverter. Choose a matching hybrid model.','error')}finally{setBusy(false)}}
 return <form className="itemized-card" onSubmit={submit}><input type="hidden" name="size" value={size}/><div className="itemized-heading"><strong>Selected Inverter</strong><span>1 unit</span></div><div className="itemized-fields"><label>Master Component<select name="inverter" defaultValue={options.some(x=>x.id===current)?current:''} required><option value="" disabled>Select an inverter</option>{groupByBrand(options).map(group=><optgroup key={group.key} label={group.label}>{group.items.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</optgroup>)}</select></label><button disabled={busy}>{busy?'Saving…':'Save'}</button></div><small>The calculator will select this inverter when you choose this package. You can still change the inverter for a project.</small></form>;
}
