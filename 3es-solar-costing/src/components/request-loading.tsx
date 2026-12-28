'use client';
import {useEffect,useState} from 'react';
import {BrandedLoading} from './branded-loading';
/** Track same-origin API calls and server actions, without tracking navigation prefetches. */
export function RequestLoading(){
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  const original=window.fetch;let active=0;let mounted=true;let timer:ReturnType<typeof setTimeout>|undefined;
  const start=()=>{active++;if(active===1)timer=setTimeout(()=>{if(mounted&&active>0)setVisible(true)},180)};
  const finish=()=>{active=Math.max(0,active-1);if(active===0){if(timer)clearTimeout(timer);timer=undefined;if(mounted)setVisible(false)}};
  const wrapped:typeof fetch=(input,init)=>{
   let tracked=false;
   try{const request=input instanceof Request?input:null;const url=new URL(request?.url??String(input),window.location.href);const method=(init?.method??request?.method??'GET').toUpperCase();tracked=url.origin===window.location.origin&&(url.pathname.startsWith('/api/')||!['GET','HEAD'].includes(method))}catch{/* Leave invalid requests to fetch. */}
   if(!tracked)return original.call(window,input,init);
   start();try{return original.call(window,input,init).finally(finish)}catch(error){finish();throw error}
  };
  window.fetch=wrapped;
  return()=>{mounted=false;if(timer)clearTimeout(timer);if(window.fetch===wrapped)window.fetch=original};
 },[]);
 return visible?<BrandedLoading message="Working"/>:null;
}
