import {BrandLogo} from '../../components/brand-logo';
import { signIn } from './actions';
export default async function Login({searchParams}:{searchParams:Promise<{error?:string;password?:string}>}) {
  const {error,password}=await searchParams;
  return <main className="login"><div className="login-brand"><BrandLogo/></div><p className="eyebrow">WELCOME TO YOUR WORKSPACE</p><h1>Welcome back.</h1><p>Sign in to access project costing.</p>{password==='changed'&&<p role="status">Password updated. Please sign in again.</p>}<form action={signIn}><label>Email<input type="email" name="email" autoComplete="username" required /></label><label>Password<input type="password" name="password" autoComplete="current-password" required /></label>{error&&<p role="alert">Invalid email or password.</p>}<button>Sign In</button></form></main>;
}
