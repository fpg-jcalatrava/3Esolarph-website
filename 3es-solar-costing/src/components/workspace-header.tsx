import Link from 'next/link';
import {signOut} from '../app/login/actions';
import {currentUser} from '../server/auth';
import {BrandLogo} from './brand-logo';
import {AdminNavigation} from './admin-navigation';
import {NotificationLink} from './notification-link';
import {MobileWorkspaceMenu} from './mobile-workspace-menu';
import {db} from '../server/db';
export async function WorkspaceHeader(){
 const user=await currentUser();
 const unread=user?.role==='ADMIN'?await db.adminNotification.count({where:{readAt:null}}):0;
 return <><div className="workspace-topbar"><div><span>Power today. Confidence for tomorrow.</span><span className="workspace-topbar-services">DESIGN · SUPPLY · INSTALL · SUPPORT</span></div></div><header className="workspace-header"><Link href={user?.role==='AGENT'?'/solar-planner':'/'} className="workspace-logo-link" aria-label="3Es Solar Project Costing home"><BrandLogo/></Link><nav className="workspace-nav" aria-label="Workspace navigation"><div className="workspace-desktop-navigation"><AdminNavigation agent={user?.role==='AGENT'}/></div><MobileWorkspaceMenu agent={user?.role==='AGENT'}/>{user?.role==='ADMIN'&&<NotificationLink initialCount={unread}/>}<form action={signOut} className="workspace-signout"><button type="submit" className="header-icon-button" title="Sign Out" aria-label="Sign Out"><svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M14 7l5 5-5 5M8 12h11"/></svg></button></form></nav></header></>;
}
