'use client';
import {useState,type FormEvent} from 'react';
import {notifySave} from './save-notification';
import {updatePackageLayout} from '../app/itemized/actions';
export function PackageLayoutForm({size,rows,strings}:{size:string;rows:number;strings:number}){
 const [status,setStatus]=useState('');
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const data=new FormData(event.currentTarget);setStatus('Saving…');try{await updatePackageLayout(data);setStatus('');notifySave('Panel layout saved.')}catch{setStatus('');notifySave('Could not save panel layout. Check the number of rows and strings.','error')}}
 return <form className="itemized-card" onSubmit={submit} onChange={()=>setStatus('')}><input type="hidden" name="size" value={size}/><div className="itemized-heading"><strong>Panel Layout and PV Strings</strong></div><div className="itemized-fields"><label>Panel Rows<input name="rows" type="number" min="1" max="1000" step="1" defaultValue={rows} required/></label><label>PV Strings<select name="strings" defaultValue={strings}>{Array.from({length:6},(_,i)=><option key={i+1} value={i+1}>{i+1} {i===0?'string':'strings'}</option>)}</select></label><button>Save</button></div><small>Each string adds 25 m of PV cable, one DC MCB, one DC SPD and one pair of PV connectors (two individual connectors). Available string counts depend on the selected inverter. Review the layout and electrical design for each project.</small><p className="package-save-status" role="status">{status}</p></form>;
}
