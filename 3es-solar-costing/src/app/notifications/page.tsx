import {redirect} from 'next/navigation';
import {WorkspaceHeader} from '../../components/workspace-header';
import {currentUser} from '../../server/auth';
import {db} from '../../server/db';
import {openNotification,markAllNotificationsRead} from './actions';
export const dynamic='force-dynamic';
export default async function Notifications(){
 const user=await currentUser();if(!user)redirect('/login');if(user.role!=='ADMIN')redirect('/solar-planner');
 const [items,unread]=await Promise.all([db.adminNotification.findMany({orderBy:{createdAt:'desc'},take:100,include:{project:{include:{customer:true}},review:{include:{quotation:true}}}}),db.adminNotification.count({where:{readAt:null}})]);
 const date=new Intl.DateTimeFormat('en-PH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Manila'});
 return <main className="workspace module-workspace"><WorkspaceHeader/><div className="page-heading"><div><p className="eyebrow">WORKSPACE / ACTIVITY</p><h1>Notifications</h1><p>Customer requests and proposal reviews that need your attention.</p></div>{unread>0&&<form action={markAllNotificationsRead}><button className="secondary">Mark All as Read</button></form>}</div><section className="notifications-panel">{!items.length?<p className="project-empty">You’re all caught up. New requests will appear here.</p>:<div className="notification-list">{items.map(item=><form action={openNotification} key={item.id}><input type="hidden" name="id" value={item.id}/><button type="submit" className={`notification-item${item.readAt?'':' is-unread'}`}><span className="notification-dot" aria-hidden="true"/><span className="notification-copy"><strong>{item.kind==='PROPOSAL_REVIEW'?'Proposal review requested':'New website proposal request'}</strong><span>{item.project?.customer?.name??'Customer'} · {item.kind==='PROPOSAL_REVIEW'?item.review?.quotation.reference:item.project?.reference}</span><small>{date.format(item.createdAt)}{!item.readAt?' · Unread':''}</small></span><span className="notification-arrow" aria-hidden="true">→</span></button></form>)}</div>}{items.length===100&&<p className="project-mail-note">Showing the most recent 100 notifications.</p>}</section></main>;
}
