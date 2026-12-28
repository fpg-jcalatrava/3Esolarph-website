'use client';
import {useEffect,useRef,useTransition,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {SystemFields} from './system-fields';
import {draftKey,readDraft,writeDraft} from '../lib/workspace-draft';
import type {SystemValues} from '../lib/system-presets';

type Option={id:string;name:string;kw?:number;brand?:string;type?:string;pvStringLimit?:import('../lib/inverter-strings').PvStringConfiguration};
type Battery={id:string;name:string;brand?:string};
type Configuration={panels:number;batteries:number;rows:number;strings:number};
export function AgentConfigurationForm({initial,initialPackage,initialBatteryId,inverters,batteries,availablePackages,packageConfigurations,packageInverters,packageBatteries,userId}:{userId:string;initial:SystemValues;initialPackage:string;initialBatteryId:string;inverters:Option[];batteries:Battery[];availablePackages:string[];packageConfigurations:Record<string,Configuration>;packageInverters:Record<string,string>;packageBatteries:Record<string,string>}){
 const router=useRouter(),[pending,startTransition]=useTransition();const formRef=useRef<HTMLFormElement>(null);const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);const key=draftKey(userId,'agent-calculator');
 useEffect(()=>{const saved=readDraft<{query?:string}>(key);if(!window.location.search&&saved?.query)router.replace(`/agent-calculator?${saved.query}`,{scroll:false});return ()=>{if(timer.current)clearTimeout(timer.current)}},[key,router]);
 function rememberDraft(){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{if(!formRef.current)return;const values=new FormData(formRef.current);const query=new URLSearchParams();for(const [name,value] of values.entries())if(typeof value==='string')query.set(name,value);writeDraft(key,{query:query.toString()});},0)}
 function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const form=new FormData(event.currentTarget);const query=new URLSearchParams();for(const [name,value] of form.entries())if(typeof value==='string')query.set(name,value);query.set('calculated','1');if(timer.current)clearTimeout(timer.current);writeDraft(key,{query:query.toString()});startTransition(()=>router.replace(`/agent-calculator?${query}`,{scroll:false}));}
 return <form ref={formRef} onChangeCapture={rememberDraft} onSubmit={submit} aria-busy={pending}><SystemFields agentBatterySelection initial={initial} initialPackage={initialPackage} initialBatteryId={initialBatteryId} inverters={inverters} presets={[]} batteryChoices={batteries} availablePackages={availablePackages} packageConfigurations={packageConfigurations} packageInverters={packageInverters} packageBatteries={packageBatteries}/><button className="calculate-button" disabled={pending}>{pending?'Calculating…':'Calculate Estimate'} <span aria-hidden="true">→</span></button></form>;
}
