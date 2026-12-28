import {beforeEach,describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({user:vi.fn(),quote:vi.fn(),redirect:vi.fn((path:string)=>{throw new Error(`redirect:${path}`)}),send:vi.fn()}));
vi.mock('server-only',()=>({}));vi.mock('next/navigation',()=>({redirect:m.redirect}));vi.mock('../../src/server/auth',()=>({currentUser:m.user}));vi.mock('../../src/server/db',()=>({db:{quotation:{findUniqueOrThrow:m.quote}}}));vi.mock('../../src/server/proposal-pdf',()=>({renderProposal:m.send}));
import {sendQuotation} from '../../src/app/quotations/[id]/actions';
beforeEach(()=>{vi.clearAllMocks();m.user.mockResolvedValue({role:'ADMIN',id:'admin',email:'admin@example.com'});m.quote.mockResolvedValue({id:'q1',revisionId:'r1',project:{createdById:null,revisions:[{id:'r2'}]}})});
describe('stale proposals',()=>{it('blocks email before rendering or sending an earlier revision',async()=>{const f=new FormData();for(const [k,v] of Object.entries({id:'q1',to:'client@example.com',subject:'Proposal',body:'Hello'}))f.set(k,v);await expect(sendQuotation(f)).rejects.toThrow('redirect:/quotations/q1?send=stale');expect(m.send).not.toHaveBeenCalled()})});
