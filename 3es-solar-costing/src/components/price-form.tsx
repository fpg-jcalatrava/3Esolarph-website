'use client';
import {notifySave} from './save-notification';
import {useState,type FormEvent} from 'react';
import { updatePrice } from '../app/pricing/actions';
export function PriceForm({id,name,pesos,status,source}:{id:string;name:string;pesos:number;status:string;source:string}) {
 const [saving,setSaving]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(saving)return;const data=new FormData(event.currentTarget);setSaving(true);try{await updatePrice(data);notifySave(`${name} price saved.`)}catch{notifySave(`Could not save ${name} price. Check the values and try again.`,'error')}finally{setSaving(false)}}
 return <form onSubmit={submit} className="price-form" aria-busy={saving}><input type="hidden" name="id" value={id}/><label>Unit cost (₱)<input name="pesos" type="number" min="0" max="100000000" step="1" defaultValue={pesos} aria-label={`${name} price in pesos`} required/></label><label>Status<select name="status" defaultValue={status} aria-label={`${name} price status`}><option>Default</option><option>Estimated</option><option>Pending</option></select></label><label>Supplier or source<input name="source" defaultValue={source} placeholder="Add a source" aria-label={`${name} price source`} maxLength={300}/></label><button>Save Price</button></form>;
}
