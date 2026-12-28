import {redirect} from 'next/navigation';
import {WorkspaceHeader} from '../../components/workspace-header';
import {currentUser} from '../../server/auth';
import {changePassword} from './actions';
import {signOut} from '../login/actions';
export default async function Account({searchParams}:{searchParams:Promise<{error?:string;saved?:string}>}){
 const user=await currentUser({allowPasswordChange:true});if(!user)redirect('/login');if(user.role!=='AGENT')redirect('/');const query=await searchParams;
 return <main className="workspace module-workspace">{!user.mustChangePassword&&<WorkspaceHeader/>}<h1>Change Password</h1><section><p>{user.email}</p>{user.mustChangePassword&&<p className="notice">For your security, change your temporary password before continuing.</p>}{query.saved&&<p role="status">Password updated.</p>}{query.error&&<p role="alert" className="warning">{query.error==='current'?'The current password is incorrect.':query.error==='reused'?'Choose a password different from your current password.':'Use at least 12 characters and make sure both new passwords match.'}</p>}<form action={changePassword}><label>Current Password<input type="password" name="current" autoComplete="current-password" required/></label><label>New Password<input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} required/></label><label>Confirm New Password<input type="password" name="confirm" autoComplete="new-password" minLength={12} maxLength={72} required/></label><button>Update Password</button></form>{user.mustChangePassword&&<form action={signOut}><button className="secondary">Sign Out</button></form>}</section></main>;
}
