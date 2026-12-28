import {beforeEach,describe,expect,it,vi} from 'vitest';
import {emptyPrebuilt} from '../../src/lib/prebuilt-package';
const mocks=vi.hoisted(()=>({authorized:vi.fn(),find:vi.fn(),components:vi.fn(),upsert:vi.fn(),audit:vi.fn(),transaction:vi.fn(),revalidate:vi.fn()}));
vi.mock('../../src/server/auth',()=>({authenticated:mocks.authorized}));
vi.mock('../../src/server/db',()=>({db:{$transaction:mocks.transaction}}));
vi.mock('next/cache',()=>({revalidatePath:mocks.revalidate}));
import {savePrebuilt} from '../../src/app/prebuilt/actions';
const draft={...emptyPrebuilt(),name:'6 kW pre-built',inverterId:'inv',lines:[{componentId:'breaker',quantity:'2',optional:false}]};
beforeEach(()=>{vi.clearAllMocks();mocks.authorized.mockResolvedValue(true);mocks.find.mockResolvedValue(null);mocks.components.mockResolvedValue([{id:'inv',category:'Inverters'},{id:'breaker',category:'Electrical_Protection'}]);mocks.transaction.mockImplementation(async(fn)=>fn({packageTemplate:{findUnique:mocks.find,upsert:mocks.upsert},component:{findMany:mocks.components},auditLog:{create:mocks.audit}}));});
describe('saving pre-built packages',()=>{
 it('stores component references and commercial settings with an audit entry',async()=>{const result=await savePrebuilt({package:draft});expect(result.version).toBe(1);expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({create:expect.objectContaining({data:expect.objectContaining({inverterId:'inv',lines:draft.lines,version:1})})}));expect(mocks.audit).toHaveBeenCalledOnce();});
 it('saves the package brand while retaining older packages without one',async()=>{await savePrebuilt({package:{...draft,brand:' GoodWe '}});expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({create:expect.objectContaining({data:expect.objectContaining({brand:'GoodWe'})})}));expect(()=>emptyPrebuilt()).not.toThrow();});
 it('rejects missing components and stale versions',async()=>{mocks.components.mockResolvedValue([{id:'inv',category:'Inverters'}]);await expect(savePrebuilt({package:draft})).rejects.toThrow('valid master components');mocks.find.mockResolvedValue({data:{version:2}});await expect(savePrebuilt({id:'prebuilt_12345678-1234-1234-1234-123456789abc',package:{...draft,version:1}})).rejects.toThrow('changed in another session');});
 it('rejects requests from non-admin users',async()=>{mocks.authorized.mockResolvedValue(false);await expect(savePrebuilt({package:draft})).rejects.toThrow('Unauthorized');expect(mocks.transaction).not.toHaveBeenCalled();});
});
