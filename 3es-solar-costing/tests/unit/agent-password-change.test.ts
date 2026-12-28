import {beforeEach,describe,expect,it,vi} from 'vitest';
import {createHmac} from 'node:crypto';
const m=vi.hoisted(()=>({get:vi.fn(),find:vi.fn(),redirect:vi.fn((path:string)=>{throw new Error('redirect:'+path)})}));
vi.mock('server-only',()=>({}));
vi.mock('next/headers',()=>({cookies:async()=>({get:m.get})}));
vi.mock('next/navigation',()=>({redirect:m.redirect}));
vi.mock('../../src/server/db',()=>({db:{appUser:{findUnique:m.find}}}));
import {currentUser} from '../../src/server/auth';

describe('agent temporary password enforcement',()=>{
 beforeEach(()=>{vi.clearAllMocks();process.env.SESSION_SECRET='test-only-secret-with-at-least-32-characters';const value='v1.'+Buffer.from(JSON.stringify({id:'agent-1',expiry:Date.now()+60000,sessionVersion:2})).toString('base64url');const signature=createHmac('sha256',process.env.SESSION_SECRET).update(value).digest('base64url');m.get.mockReturnValue({value:value+'.'+signature});m.find.mockResolvedValue({id:'agent-1',email:'agent@example.test',role:'AGENT',active:true,sessionVersion:2,mustChangePassword:true})});
 it('redirects a temporary-password session away from protected routes',async()=>{await expect(currentUser()).rejects.toThrow('redirect:/account?required=1')});
 it('allows the same session to access the password change flow',async()=>{await expect(currentUser({allowPasswordChange:true})).resolves.toMatchObject({id:'agent-1',mustChangePassword:true})});
 it('allows normal access after the password is changed',async()=>{m.find.mockResolvedValue({id:'agent-1',email:'agent@example.test',role:'AGENT',active:true,sessionVersion:2,mustChangePassword:false});await expect(currentUser()).resolves.toMatchObject({id:'agent-1',mustChangePassword:false})});
 it('rejects a session invalidated by a password reset',async()=>{m.find.mockResolvedValue({id:'agent-1',email:'agent@example.test',role:'AGENT',active:true,sessionVersion:3,mustChangePassword:true});await expect(currentUser({allowPasswordChange:true})).resolves.toBeNull()});
});
