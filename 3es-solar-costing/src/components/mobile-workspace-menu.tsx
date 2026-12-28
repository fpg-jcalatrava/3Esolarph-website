'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef} from 'react';
import {groups,agentGroups} from './admin-navigation';

export function MobileWorkspaceMenu({agent}:{agent:boolean}){
 const ref=useRef<HTMLDetailsElement>(null),pathname=usePathname();
 useEffect(()=>{const outside=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))ref.current?.removeAttribute('open')};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&ref.current?.open){ref.current.removeAttribute('open');ref.current.querySelector('summary')?.focus()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}},[]);
 const close=()=>ref.current?.removeAttribute('open');
 return <details className="workspace-mobile-menu" key={pathname} ref={ref}><summary><span>Menu</span><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><nav className="workspace-mobile-panel" aria-label="Mobile workspace navigation">{(agent?agentGroups:groups).map(group=><div className="workspace-mobile-group" key={group.label}><strong>{group.label}</strong>{group.links.map(link=><Link key={link.href} href={link.href} onClick={close}>{link.label}</Link>)}</div>)}</nav></details>;
}
