'use client';
import {useEffect,useRef,useState} from 'react';
type Notice={message:string;kind:'success'|'error'};
export function notifySave(message:string,kind:Notice['kind']='success') {window.dispatchEvent(new CustomEvent('workspace-save-notification',{detail:{message,kind}}));}
export function SaveNotification(){
 const [notice,setNotice]=useState<Notice|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const handler=(event:Event)=>setNotice((event as CustomEvent<Notice>).detail);window.addEventListener('workspace-save-notification',handler);return()=>window.removeEventListener('workspace-save-notification',handler)},[]);
 useEffect(()=>{if(notice&&dialog.current&&!dialog.current.open)dialog.current.showModal()},[notice]);
 return <dialog ref={dialog} className={`transaction-dialog ${notice?.kind??'success'}`} aria-labelledby="transaction-dialog-title" aria-describedby="transaction-dialog-message" onClose={()=>setNotice(null)}>{notice&&<><div className="transaction-dialog-icon" aria-hidden="true">{notice.kind==='error'?'!':'✓'}</div><h2 id="transaction-dialog-title">{notice.kind==='error'?'Something Needs Attention':'Completed'}</h2><p id="transaction-dialog-message">{notice.message}</p><button type="button" onClick={()=>dialog.current?.close()}>Done</button></>}</dialog>;
}
export function SaveFlash({message,kind='success',clearParams=['saved','error']}:{message:string;kind?:Notice['kind'];clearParams?:string[]}){
 const paramsKey=clearParams.join(',');
 useEffect(()=>{const timer=window.setTimeout(()=>notifySave(message,kind),0);const url=new URL(window.location.href);for(const param of paramsKey.split(','))url.searchParams.delete(param);window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);return()=>window.clearTimeout(timer)},[message,kind,paramsKey]);
 return null;
}
