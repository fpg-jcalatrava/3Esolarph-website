'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';

const PIXEL_ID='1438755308333588';
const STORAGE_KEY='3es-marketing-consent';
type Consent='pending'|'undecided'|'accepted'|'declined';
type PixelFunction={ (...args:unknown[]):void; callMethod?: (...args:unknown[])=>void; queue:unknown[][]; push?:PixelFunction; loaded?:boolean; version?:string };
declare global {interface Window {fbq?:PixelFunction; _fbq?:PixelFunction}}

function startPixel(){
 if(window.fbq)return;
 const pixel:PixelFunction=(...args:unknown[])=>{if(pixel.callMethod)pixel.callMethod(...args);else pixel.queue.push(args)};
 pixel.queue=[];pixel.push=pixel;pixel.loaded=true;pixel.version='2.0';window.fbq=pixel;window._fbq=pixel;
 const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(script);
 pixel('consent','grant');pixel('init',PIXEL_ID);
}

export function MetaPixel(){
 const pathname=usePathname();const [consent,setConsent]=useState<Consent>('pending');const [settingsOpen,setSettingsOpen]=useState(false);const lastPage=useRef<string|null>(null);
 useEffect(()=>{let saved:string|null=null;try{saved=localStorage.getItem(STORAGE_KEY)}catch{}setConsent(saved==='accepted'||saved==='declined'?saved:'undecided');const open=()=>setSettingsOpen(true);window.addEventListener('3es-cookie-settings',open);return()=>window.removeEventListener('3es-cookie-settings',open)},[]);
 useEffect(()=>{const sync=(event:StorageEvent)=>{if(event.key!==STORAGE_KEY)return;if(event.newValue==='declined'&&window.fbq){window.fbq('consent','revoke');window.location.reload();return}setConsent(event.newValue==='accepted'||event.newValue==='declined'?event.newValue:'undecided')};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)},[]);
 useEffect(()=>{if(consent!=='accepted'||!pathname)return;startPixel();if(lastPage.current!==pathname){window.fbq?.('track','PageView');lastPage.current=pathname}},[consent,pathname]);
 function choose(next:'accepted'|'declined'){
  try{localStorage.setItem(STORAGE_KEY,next)}catch{}
  if(next==='declined'&&consent==='accepted'){window.fbq?.('consent','revoke');window.location.reload();return}
  setConsent(next);setSettingsOpen(false);
 }
 if(consent==='pending'||(consent!=='undecided'&&!settingsOpen))return null;
 return <aside className="cookie-notice" aria-label="Advertising cookie preferences"><div><strong>Choose your cookie preferences</strong><p>With your permission, we use Meta Pixel to understand website visits and improve our advertising. You can change your choice anytime in Cookie Settings. <Link href="/privacy-policy">Privacy policy</Link></p></div><div className="cookie-notice-actions"><button type="button" className="cookie-decline" onClick={()=>choose('declined')}>Decline</button><button type="button" onClick={()=>choose('accepted')}>Allow advertising cookies</button></div></aside>;
}

export function CookieSettings(){return <button type="button" className="footer-cookie-settings" onClick={()=>window.dispatchEvent(new Event('3es-cookie-settings'))}>Cookie Settings</button>}
