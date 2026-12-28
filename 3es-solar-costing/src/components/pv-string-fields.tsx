'use client';
import {useState} from 'react';
import type {PvStringConfiguration} from '../lib/inverter-strings';
export function PvStringFields({value}:{value?:PvStringConfiguration}){
 const [status,setStatus]=useState(value?.status??'provisional');
 return <><label>Maximum PV Strings<input name="maxPvStrings" type="number" min="1" max="6" step="1" defaultValue={value?.max??''} required={status==='verified'} placeholder="Not configured"/><small>Leave blank when unknown. The calculator currently supports up to 6 strings.</small></label><label>String Limit Status<select name="pvStringStatus" value={status} onChange={e=>setStatus(e.target.value as 'provisional'|'verified')}><option value="provisional">Provisional — needs verification</option><option value="verified">Verified against source</option></select></label><label>Datasheet or Source<input name="pvStringSource" type="text" maxLength={500} defaultValue={value?.source??''} required={status==='verified'} placeholder="Manufacturer datasheet or link"/><small>Required when verified. Changing inverter identity resets verification.</small></label></>;
}
