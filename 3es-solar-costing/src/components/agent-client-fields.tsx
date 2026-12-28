'use client';
import {useEffect,useState} from 'react';
import {draftKey,readDraft,writeDraft} from '../lib/workspace-draft';
type ClientDetails={customer:string;site:string;email:string};
export function AgentClientFields({userId,module,initial}:{userId:string;module:'solar-planner'|'agent-calculator';initial?:ClientDetails}){
 const key=`${draftKey(userId,module)}:client`,hasInitial=initial!==undefined,[details,setDetails]=useState<ClientDetails>(initial??{customer:'',site:'',email:''}),[ready,setReady]=useState(false);
 useEffect(()=>{if(!hasInitial){const saved=readDraft<ClientDetails>(key);if(saved&&typeof saved.customer==='string'&&typeof saved.site==='string'&&typeof saved.email==='string')setDetails(saved)}setReady(true)},[key,hasInitial]);
 useEffect(()=>{if(ready)writeDraft(key,details)},[key,ready,details]);
 const update=(field:keyof ClientDetails,value:string)=>{const next={...details,[field]:value};setDetails(next);writeDraft(key,next)};
 return <><label>Client Name<input name="customer" maxLength={150} value={details.customer} onChange={e=>update('customer',e.target.value)} required/></label><label>Installation Site<input name="site" maxLength={300} value={details.site} onChange={e=>update('site',e.target.value)} required/></label><label>Client Email<input type="email" name="email" maxLength={254} value={details.email} onChange={e=>update('email',e.target.value)} required/></label></>;
}
