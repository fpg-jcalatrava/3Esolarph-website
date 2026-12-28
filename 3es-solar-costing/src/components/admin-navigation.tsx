'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
export const groups=[
 {label:'Sales',description:'Plan and share proposals',links:[{href:'/solar-planner',label:'Solar Planner',description:'Find the right solar system'},{href:'/packages',label:'Solar Packages',description:'View current package offerings'},{href:'/inquiries',label:'Customer Inquiries',description:'Review website requests'}]},
 {label:'Projects',description:'Manage project work',links:[{href:'/',label:'Project Costing',description:'Build a system estimate'},{href:'/projects',label:'Projects',description:'Projects, proposals and reviews'}]},
 {label:'Configuration',description:'Manage your workspace',links:[{href:'/pricing',label:'Master Pricing',description:'Maintain component costs'},{href:'/itemized',label:'Package Configuration',description:'Configure package defaults'},{href:'/prebuilt',label:'Pre-Built Packages',description:'Configure assembled packages'},{href:'/publishing',label:'Public Website',description:'Review and publish packages'},{href:'/users',label:'User Management',description:'Manage agent access'}]},
];
export const agentGroups=[
 {label:'Sales',description:'Plan and share proposals',links:[{href:'/solar-planner',label:'Solar Planner',description:'Find the right solar system'},{href:'/packages',label:'Solar Packages',description:'View current package offerings'},{href:'/inquiries',label:'Customer Inquiries',description:'Review your website requests'}]},
 {label:'Projects',description:'Manage project work',links:[{href:'/agent-calculator',label:'Project Costing',description:'Build a system estimate'},{href:'/projects?tab=proposals',label:'Projects',description:'Your projects and proposals'}]},
 {label:'Account',description:'Manage your account',links:[{href:'/account',label:'Change Password',description:'Update your sign-in password'}]},
];
const matches=(path:string,href:string)=>{const target=href.split('?')[0];return target==='/'?path==='/':path===target||path.startsWith(`${target}/`)};
export function AdminNavigation({agent=false}:{agent?:boolean}){
 const [open,setOpen]=useState<string|null>(null);const ref=useRef<HTMLDivElement>(null);const pathname=usePathname();
 useEffect(()=>{const outside=(event:PointerEvent)=>{if(!ref.current?.contains(event.target as Node))setOpen(null)};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(null)};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}},[]);
 return <div className="admin-nav-groups" ref={ref}>{(agent?agentGroups:groups).map(group=>{const active=group.links.some(link=>matches(pathname,link.href));return <div className="admin-nav-group" key={group.label}><button type="button" className={`admin-nav-trigger${active?' is-active':''}`} aria-expanded={open===group.label} aria-controls={`nav-${group.label}`} onClick={()=>setOpen(open===group.label?null:group.label)}>{group.label}<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></button><div className="admin-nav-menu" id={`nav-${group.label}`} hidden={open!==group.label}><div className="admin-nav-menu-heading"><strong>{group.label}</strong><small>{group.description}</small></div>{group.links.map(link=><Link key={link.href} href={link.href} aria-current={matches(pathname,link.href)?'page':undefined} onClick={()=>setOpen(null)}><span>{link.label}</span><small>{link.description}</small></Link>)}</div></div>})}</div>;
}
