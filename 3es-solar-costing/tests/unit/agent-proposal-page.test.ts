import {describe,it,expect,vi} from 'vitest';
import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
vi.stubGlobal('React',React);
const m=vi.hoisted(()=>({user:vi.fn(),project:vi.fn(),component:vi.fn(),catalog:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({redirect:()=>{throw Error('redirect')},notFound:()=>{throw Error('not found')}}));
vi.mock('next/link',()=>({default:()=>null}));
vi.mock('../../src/server/auth',()=>({currentUser:m.user}));
vi.mock('../../src/server/db',()=>({db:{project:{findUnique:m.project},component:{findUnique:m.component}}}));
vi.mock('../../src/server/catalog',()=>({getCatalog:m.catalog}));
vi.mock('../../src/app/projects/[id]/approve/actions',()=>({approveCosting:vi.fn()}));
vi.mock('../../src/components/workspace-header',()=>({WorkspaceHeader:()=>null}));
vi.mock('../../src/components/planner-system-editor',()=>({PlannerSystemEditor:()=>null}));
import Approve from '../../src/app/projects/[id]/approve/page';
import {PlannerSystemEditor} from '../../src/components/planner-system-editor';
function find(value:unknown,target:unknown):Record<string,unknown>|undefined{if(!value||typeof value!=='object')return;const x=value as {type?:unknown;props?:Record<string,unknown>};if(x.type===target)return x.props;const children=x.props?.children;for(const child of Array.isArray(children)?children:[children]){const result=find(child,target);if(result)return result}}
describe('agent proposal page',()=>{
 it('shows read-only proposal fields without a system editor for the agent',async()=>{m.user.mockResolvedValue({id:'a1',role:'AGENT'});m.project.mockResolvedValue({createdById:'a1',status:'DRAFT',site:'Cavite',customer:{name:'Customer'},revisions:[{id:'r1',number:1,state:'DRAFT',snapshot:{input:{groups:[{componentId:'inv6',batteries:1}],panels:10,strings:2,itemized:[]},calculation:{lines:[],missing:[],financials:{total:'35000000'}}}}]});m.component.mockResolvedValue({id:'inv6',brand:'Deye',details:{kw:6}});m.catalog.mockResolvedValue({components:[{id:'inv6',name:'Deye',brand:'Deye',category:'Inverters',type:'Hybrid',kw:6},{id:'inv10',name:'Solis',brand:'Solis',category:'Inverters',type:'Hybrid',kw:6},{id:'inv17',name:'Other',category:'Inverters',type:'Hybrid',kw:8}]});const page=await Approve({params:Promise.resolve({id:'p1'}),searchParams:Promise.resolve({source:'planner'})});expect(find(page,PlannerSystemEditor)).toBeUndefined();const fieldset=find(page,'fieldset');expect(fieldset?.disabled).toBe(true);m.user.mockResolvedValue({id:'admin',role:'ADMIN'});const admin=await Approve({params:Promise.resolve({id:'p1'}),searchParams:Promise.resolve({source:'planner'})});expect(find(admin,PlannerSystemEditor)).toBeDefined();expect(find(admin,'fieldset')?.disabled).toBe(false);});
 it('shows saved itemized and financial costs only to administrators',async()=>{
  const snapshot={input:{packageKey:'6',commercial:{extra:'123400',discount:'0'},groups:[{componentId:'inv6',batteries:1}],panels:10,strings:2,itemized:[]},calculation:{pvWatts:6200,lines:[{key:'sixkw_inverter',id:'sixkw_inverter',name:'Saved Inverter',quantity:1,unitCentavos:'4500000',subtotal:'4500000'}],missing:[],financials:{direct:'28878500',markupAmount:'5775700',total:'35000000',profit:'6121500'}}};
  m.project.mockResolvedValue({createdById:'a1',status:'DRAFT',site:'Cavite',customer:{name:'Customer'},revisions:[{id:'r1',number:1,state:'DRAFT',snapshot}]});m.component.mockResolvedValue({id:'inv6',brand:'Deye',details:{kw:6}});m.catalog.mockResolvedValue({components:[{id:'inv6',name:'Deye',brand:'Deye',category:'Inverters',type:'Hybrid',kw:6}]});
  m.user.mockResolvedValue({id:'admin',role:'ADMIN'});const admin=renderToStaticMarkup(await Approve({params:Promise.resolve({id:'p1'}),searchParams:Promise.resolve({source:'planner'})}));expect(admin).toContain('Package Costing Details');expect(admin).toContain('Saved Inverter');expect(admin).toContain('₱288,785.00');expect(admin).toContain('₱61,215.00');
  m.user.mockResolvedValue({id:'a1',role:'AGENT'});const agentPage=await Approve({params:Promise.resolve({id:'p1'}),searchParams:Promise.resolve({source:'planner'})});const agent=renderToStaticMarkup(agentPage);expect(agent).toContain('YOUR SYSTEM');expect(agent).toContain('Estimated Savings and Payback');expect(agent).not.toContain('System Equipment');expect(admin).toContain('System Equipment');expect(agent).toContain('Saved Inverter');expect(agent).toContain('10 × 620 W');expect(agent).toContain('6.2 kWp total · 2 PV strings');expect(agent).not.toContain('Package Details');expect(agent).not.toContain('Included Equipment and Materials');expect(agent).not.toContain('Package Costing Details');expect(agent).not.toContain('Unit cost');expect(agent).not.toContain('Markup');expect(agent).not.toContain('₱288,785.00');expect(agent).not.toContain('₱61,215.00');expect(JSON.stringify(agentPage)).not.toContain('28878500');expect(JSON.stringify(agentPage)).not.toContain('4500000');expect(agent).toContain('₱350,000.00');
 });

});
