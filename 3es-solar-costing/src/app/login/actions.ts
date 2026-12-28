'use server';
import { redirect } from 'next/navigation';
import { login, logout, currentUser } from '../../server/auth';
import {allowLoginAttempt} from '../../server/login-throttle';
export async function signIn(form:FormData) {
  const email=String(form.get('email')??''); const password=String(form.get('password')??'');
  if (email.length>254 || password.length>256 || !await allowLoginAttempt() || !(await login(email,password))) redirect('/login?error=1');
  redirect((await currentUser())?.role==='AGENT'?'/solar-planner':'/');
}
export async function signOut() { await logout(); redirect('/login'); }
