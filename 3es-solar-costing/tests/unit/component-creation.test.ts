import {beforeEach,describe,expect,it,vi} from 'vitest';
const m=vi.hoisted(()=>({auth:vi.fn(),component:vi.fn(),price:vi.fn(),audit:vi.fn(),transaction:vi.fn()}));
vi.mock('server-only',()=>({}));vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));vi.mock('../../src/server/auth',()=>({authenticated:m.auth}));vi.mock('../../src/server/db',()=>({db:{$transaction:m.transaction}}));
import {createComponent} from '../../src/app/pricing/actions';
function form(status='Estimated'){const f=new FormData();for(const [key,value] of Object.entries({name:'Sample rail',category:'Mounting_Hardware',unit:'piece',brand:'',model:'',pesos:'550',status,source:'Supplier'}))f.set(key,value);return f}
beforeEach(()=>{vi.clearAllMocks();m.auth.mockResolvedValue(true);m.transaction.mockImplementation(async fn=>fn({component:{create:m.component},supplierPrice:{create:m.price},auditLog:{create:m.audit}}))});
describe('master component creation',()=>{
 it('stores a new material and its source price together',async()=>{await createComponent(form());expect(m.component).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({name:'Sample rail',category:'Mounting_Hardware',unit:'piece'})}));expect(m.price).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({amountCentavos:55000n,status:'Estimated'})}));expect(m.audit).toHaveBeenCalledOnce()});
 it('keeps pending prices unknown',async()=>{await createComponent(form('Pending'));expect(m.price).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({amountCentavos:null})}))});
 it('rejects non-admin creation',async()=>{m.auth.mockResolvedValue(false);await expect(createComponent(form())).rejects.toThrow('Unauthorized');expect(m.transaction).not.toHaveBeenCalled()});
 it('stores a new inverter string configuration',async()=>{const f=form();for(const [k,v] of Object.entries({name:'',category:'Inverters',brand:'Example',model:'EX-6',kw:'6',type:'Hybrid',maxPvStrings:'3',pvStringStatus:'provisional',pvStringSource:''}))f.set(k,v);await createComponent(f);expect(m.component.mock.calls[0][0].data.details.pvStringLimit).toEqual({max:3,status:'provisional',source:''});});
});
