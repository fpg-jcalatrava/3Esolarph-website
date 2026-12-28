import 'server-only';
import {createHash} from 'node:crypto';
import {headers} from 'next/headers';
import {db} from './db';
const windowMs=10*60*1000;
/** Trusted reverse proxy must overwrite X-Real-IP. Otherwise use one shared bucket. */
export async function allowLoginAttempt(){
 const ip=process.env.TRUST_PROXY==='1'?(await headers()).get('x-real-ip')?.slice(0,80):undefined;
 const key=createHash('sha256').update(ip||'shared').update(':').update(String(Math.floor(Date.now()/windowMs))).digest('hex');
 const expiresAt=new Date((Math.floor(Date.now()/windowMs)+2)*windowMs);
 const rows=await db.$queryRaw<{attempts:number}[]>`INSERT INTO "LoginThrottle" ("key", "attempts", "expiresAt") VALUES (${key}, 1, ${expiresAt}) ON CONFLICT ("key") DO UPDATE SET "attempts" = "LoginThrottle"."attempts" + 1 RETURNING "attempts"`;
 if(Math.random()<0.01)await db.loginThrottle.deleteMany({where:{expiresAt:{lt:new Date()}}});
 return (rows[0]?.attempts??Infinity)<=10;
}
