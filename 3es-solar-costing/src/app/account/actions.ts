'use server';
import bcrypt from 'bcryptjs';
import {redirect} from 'next/navigation';
import {currentUser,logout} from '../../server/auth';
import {db} from '../../server/db';
export async function changePassword(form:FormData){
 const user=await currentUser({allowPasswordChange:true});if(!user||user.role!=='AGENT')throw new Error('Unauthorized');
 const old=String(form.get('current')??''),next=String(form.get('password')??''),confirm=String(form.get('confirm')??'');
 if(next.length<12||Buffer.byteLength(next,'utf8')>72||next!==confirm||old.length>256)redirect('/account?error=validation');
 const record=await db.appUser.findUnique({where:{id:user.id}});if(!record||!await bcrypt.compare(old,record.passwordHash))redirect('/account?error=current');
 if(await bcrypt.compare(next,record.passwordHash))redirect('/account?error=reused');
 const changed=await db.appUser.updateMany({where:{id:user.id,active:true,sessionVersion:record.sessionVersion},data:{passwordHash:await bcrypt.hash(next,12),mustChangePassword:false,sessionVersion:{increment:1}}});if(changed.count!==1)throw new Error('Account changed. Please sign in again.');
 await logout();redirect('/login?password=changed');
}
