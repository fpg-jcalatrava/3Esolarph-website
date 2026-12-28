'use client';

import {useState, type FormEvent, type ReactNode} from 'react';
import {notifySave} from './save-notification';
import {updateItemized} from '../app/itemized/actions';

export function PackageDefaultForm({children}:{children:ReactNode}) {
  const [status,setStatus]=useState<'idle'|'saving'|'saved'|'error'>('idle');
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(status==='saving') return;
    const data=new FormData(event.currentTarget);
    setStatus('saving');
    try { await updateItemized(data); setStatus('saved'); notifySave('Package defaults saved.'); }
    catch { setStatus('error'); notifySave('Could not save package defaults. Check the values and try again.','error'); }
  }
  return <form onSubmit={submit} onChange={()=>{if(status!=='saving')setStatus('idle')}} aria-busy={status==='saving'}>
    {children}
    <p className={`package-save-status ${status}`} role={status==='error'?'alert':'status'} aria-live="polite">{status==='saving'?'Saving…':''}</p>
  </form>;
}
