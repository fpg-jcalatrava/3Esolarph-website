import {describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({user:vi.fn(),project:vi.fn(),catalog:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('../../src/server/auth',()=>({currentUser:m.user}));
vi.mock('../../src/server/db',()=>({db:{project:{findUniqueOrThrow:m.project}}}));
vi.mock('../../src/server/catalog',()=>({getCatalog:m.catalog,jsonSafe:(x:unknown)=>x}));
import {updatePlannerSystem} from '../../src/app/solar-planner/quote/[id]/actions';
describe('agent proposal system updates',()=>{
 it('rejects agents calling the update action directly',async()=>{m.user.mockResolvedValue({id:'agent1',role:'AGENT'});m.project.mockResolvedValue({createdById:'agent1'});const f=new FormData();f.set('projectId','p1');f.set('revision','1');f.set('inverter','inv6');const result=await updatePlannerSystem(f);expect(result.ok).toBe(false);expect(m.catalog).not.toHaveBeenCalled();});
});
