import {beforeEach,describe,expect,it,vi} from 'vitest';
const mocks=vi.hoisted(()=>({user:vi.fn(),packages:vi.fn(),render:vi.fn(),send:vi.fn(),audit:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('../../src/server/auth',()=>({currentUser:mocks.user}));
vi.mock('../../src/server/db',()=>({db:{auditLog:{create:mocks.audit}}}));
vi.mock('../../src/server/package-summaries',()=>({getPackageSummaries:mocks.packages}));
vi.mock('../../src/server/package-sheet',()=>({renderPackageSheet:mocks.render}));
vi.mock('../../src/server/package-sheet-email',()=>({sendSheetEmail:mocks.send}));
import {sendPackageSheet,type SendSheetState} from '../../src/app/packages/actions';
const initial:SendSheetState={kind:'idle',message:''};
function form(){const f=new FormData();f.set('to','client@example.com');f.set('subject','Package options');f.set('body','Here are our packages.');f.set('format','full');f.append('package','6');return f}
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('SMTP_HOST','smtp.example.com');mocks.user.mockResolvedValue({role:'AGENT',id:'a',email:'agent@example.com'});mocks.packages.mockResolvedValue([{key:'6',priceCentavos:35000000n}]);mocks.render.mockResolvedValue(Buffer.from('%PDF-test'));mocks.send.mockResolvedValue({clientAccepted:true,bccAccepted:true,ccAccepted:true});mocks.audit.mockResolvedValue({})});
describe('package sheet email',()=>{
 it('sends the selected current PDF and copies the signed-in agent',async()=>{const result=await sendPackageSheet(initial,form());expect(result.kind).toBe('success');expect(mocks.render).toHaveBeenCalledWith([{key:'6',priceCentavos:'35000000'}],'full');expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({to:'client@example.com',cc:'agent@example.com',filename:'3Es-Solar-Full-Package-Sheet.pdf'}),expect.any(Buffer));expect(mocks.audit).toHaveBeenCalledOnce()});
 it('requires a signed-in user before loading or sending',async()=>{mocks.user.mockResolvedValue(null);expect((await sendPackageSheet(initial,form())).kind).toBe('error');expect(mocks.send).not.toHaveBeenCalled()});
 it('does not send unavailable or unpriced packages',async()=>{mocks.packages.mockResolvedValue([{key:'6',priceCentavos:null}]);expect((await sendPackageSheet(initial,form())).kind).toBe('error');expect(mocks.render).not.toHaveBeenCalled();expect(mocks.send).not.toHaveBeenCalled()});
 it('rejects duplicate or missing package selections',async()=>{const f=form();f.append('package','6');expect((await sendPackageSheet(initial,f)).kind).toBe('error');f.delete('package');expect((await sendPackageSheet(initial,f)).kind).toBe('error');expect(mocks.send).not.toHaveBeenCalled()});
 it('reports partial acceptance without claiming delivery',async()=>{mocks.send.mockResolvedValue({clientAccepted:true,bccAccepted:false,ccAccepted:true});const result=await sendPackageSheet(initial,form());expect(result.kind).toBe('partial');expect(result.message).toContain('before retrying')});
 it('does not copy an admin sender as an agent',async()=>{mocks.user.mockResolvedValue({role:'ADMIN',id:'admin',email:'admin@example.com'});await sendPackageSheet(initial,form());expect(mocks.send.mock.calls[0][0]).not.toHaveProperty('cc')});
 it('reports an uncertain send without automatically retrying',async()=>{mocks.send.mockRejectedValue(new Error('timeout'));const result=await sendPackageSheet(initial,form());expect(result.kind).toBe('error');expect(result.message).toContain('before retrying');expect(mocks.send).toHaveBeenCalledOnce()});
});
