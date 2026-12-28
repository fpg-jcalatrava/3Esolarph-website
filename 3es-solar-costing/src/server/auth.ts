import 'server-only';
import {createHmac,timingSafeEqual,createHash,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {cookies} from 'next/headers';
import bcrypt from 'bcryptjs';
import {redirect} from 'next/navigation';
import {db} from './db';
const cookieName='costing_session';const lifetime=8*60*60;
function secret(){const value=process.env.SESSION_SECRET;if(!value||value.length<32)throw new Error('SESSION_SECRET must contain at least 32 characters');return value}
const sign=(text:string)=>createHmac('sha256',secret()).update(text).digest('base64url');
function valid(value:string,signature:string){const a=Buffer.from(sign(value)),b=Buffer.from(signature);return a.length===b.length&&timingSafeEqual(a,b)}
export type Principal={role:'ADMIN'|'AGENT';id:string;email:string;sessionVersion?:number;mustChangePassword?:boolean};
export async function currentUser(options?:{allowPasswordChange?:boolean}):Promise<Principal|null>{
 const value=(await cookies()).get(cookieName)?.value;if(!value)return null;const parts=value.split('.');
 if(parts.length===2){const [expiry,signature]=parts;if(!/^\d+$/.test(expiry)||Number(expiry)<Date.now()||!valid(expiry,signature))return null;return {role:'ADMIN',id:'admin',email:process.env.ADMIN_EMAIL??'admin'}}
 if(parts.length!==3||parts[0]!=='v1'||!valid(`${parts[0]}.${parts[1]}`,parts[2]))return null;
 let user:Principal|null=null;
 try{const payload=JSON.parse(Buffer.from(parts[1],'base64url').toString()) as {id?:string;expiry?:number;sessionVersion?:number};if(!payload.id||!payload.expiry||payload.expiry<Date.now())return null;const record=await db.appUser.findUnique({where:{id:payload.id}});if(record?.active&&record.role==='AGENT'&&(payload.sessionVersion??0)===record.sessionVersion)user={role:'AGENT',id:record.id,email:record.email,sessionVersion:record.sessionVersion,mustChangePassword:record.mustChangePassword}}catch{return null}
 if(user?.mustChangePassword&&!options?.allowPasswordChange)redirect('/account?required=1');
 return user;
}
export async function authenticated(){return (await currentUser())?.role==='ADMIN'}
export async function plannerAuthenticated(){return Boolean(await currentUser())}
export async function login(email:string,password:string){
 const normalized=email.trim().toLowerCase();if(!process.env.ADMIN_EMAIL||!process.env.ADMIN_PASSWORD_HASH)throw new Error('Admin credentials are not configured');
 let principal:Principal|null=null;if(normalized===process.env.ADMIN_EMAIL.toLowerCase()&&await bcrypt.compare(password,process.env.ADMIN_PASSWORD_HASH))principal={role:'ADMIN',id:'admin',email:normalized};
 if(!principal){const agent=await db.appUser.findUnique({where:{email:normalized}});if(agent?.active&&agent.role==='AGENT'&&await bcrypt.compare(password,agent.passwordHash))principal={role:'AGENT',id:agent.id,email:agent.email,sessionVersion:agent.sessionVersion}}
 if(!principal)return false;const expiry=Date.now()+lifetime*1000;
 const token=principal.role==='ADMIN'?`${expiry}.${sign(String(expiry))}`:(()=>{const data=`v1.${Buffer.from(JSON.stringify({id:principal!.id,expiry,sessionVersion:principal!.sessionVersion})).toString('base64url')}`;return `${data}.${sign(data)}`})();
 (await cookies()).set(cookieName,token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:lifetime});return true;
}
export function plannerSignature(fields:Record<string,string>){return sign(JSON.stringify(Object.entries(fields).sort(([a],[b])=>a.localeCompare(b))))}
export function verifyPlannerSignature(fields:Record<string,string>,signature:string){return valid(JSON.stringify(Object.entries(fields).sort(([a],[b])=>a.localeCompare(b))),signature)}
export async function logout(){(await cookies()).delete(cookieName)}
export const plannerProtectedFields=['packageKey','inverter','batteryId','panels','batteries','rows','strings','itemized','markupMode','markupValue','contingency','extra','discount','vat','roundTo','minimumTotal','solar_bill','solar_rate','solar_daytime','solar_shade','solar_sun','solar_performance','issuedAt'] as const;
export function plannerFields(form:FormData){return Object.fromEntries(plannerProtectedFields.map(key=>[key,String(form.get(key)??'')]))}

export function sealPlanner(fields:Record<string,string>){const iv=randomBytes(12),key=createHash('sha256').update(secret()).update('planner-payload').digest(),cipher=createCipheriv('aes-256-gcm',key,iv),data=Buffer.concat([cipher.update(JSON.stringify(fields),'utf8'),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url')}
export function openPlanner(token:string):Record<string,string>{const raw=Buffer.from(token,'base64url');if(raw.length<29||raw.length>50000)throw new Error('Invalid recommendation');const key=createHash('sha256').update(secret()).update('planner-payload').digest(),decipher=createDecipheriv('aes-256-gcm',key,raw.subarray(0,12));decipher.setAuthTag(raw.subarray(12,28));const result=JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString('utf8'));if(!result||typeof result!=='object'||Array.isArray(result))throw new Error('Invalid recommendation');return result}
