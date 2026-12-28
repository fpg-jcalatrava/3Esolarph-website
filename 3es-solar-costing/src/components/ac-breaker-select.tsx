'use client';
import {useId,useMemo,useState} from 'react';
type Choice={id:string;name:string};
const kindOf=(name:string):'MCB'|'MCCB'|''=>/\bMCCB\b/i.test(name)?'MCCB':/\bMCB\b/i.test(name)?'MCB':'';
export function AcBreakerSelect({choices,current,label}:{choices:Choice[];current:string;label:string}){
 const groupId=useId();
 const selected=choices.find(choice=>choice.id===current);
 const [kind,setKind]=useState<'MCB'|'MCCB'|''>(()=>selected?kindOf(selected.name):'');
 const [value,setValue]=useState(()=>selected&&/\b\d+\s*A\b/i.test(selected.name)?selected.id:'');
 const filtered=useMemo(()=>choices.filter(choice=>kindOf(choice.name)===kind&&/\b\d+\s*A\b/i.test(choice.name)),[choices,kind]);
 return <><fieldset className="ac-breaker-type"><legend>Breaker Type</legend><div className="ac-breaker-type-options">{(['MCB','MCCB'] as const).map(option=><label key={option}><input type="radio" name={`${groupId}-breaker-type`} value={option} checked={kind===option} required onChange={()=>{setKind(option);setValue('')}}/><span>{option}</span></label>)}</div></fieldset><label>AC Breaker<select name="masterId" aria-label={`${label} master component`} value={value} required onChange={event=>setValue(event.target.value)}><option value="">{kind?'Select amperage':'Select type first'}</option>{filtered.map(choice=><option key={choice.id} value={choice.id}>{choice.name}</option>)}</select>{selected&&!/\b\d+\s*A\b/i.test(selected.name)&&<small>Previously saved: {selected.name}. Choose a rated breaker when updating this row.</small>}</label></>;
}
