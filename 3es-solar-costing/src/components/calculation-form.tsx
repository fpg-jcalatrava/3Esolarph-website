'use client';
import {appPath} from '../lib/app-path';

import {useState, type FormEvent, type ReactNode} from 'react';
import {useRouter} from 'next/navigation';

export function CalculationForm({children}:{children:ReactNode}) {
  const router=useRouter();
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(pending) return;
    setPending(true);
    setError('');
    try {
      const response=await fetch(appPath('/api/calculate'),{method:'POST',body:new FormData(event.currentTarget)});
      if(!response.ok) throw new Error(response.status===401?'Your session has expired. Please sign in again.':await response.text());
      const destination=new URL(response.url);
      if(!response.redirected || destination.origin!==window.location.origin || destination.pathname!=='/' || !destination.searchParams.has('preview')) throw new Error('Unable to open the estimate. Please try again.');
      router.replace(destination.pathname+destination.search,{scroll:false});
    } catch(e) {
      setError(e instanceof Error?e.message:'Unable to calculate the estimate. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <form method="post" action={appPath('/api/calculate')} onSubmit={submit} aria-busy={pending}>{children}{error&&<p role="alert">{error}</p>}</form>;
}
