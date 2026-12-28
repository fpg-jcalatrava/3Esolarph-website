import {describe,it,expect} from 'vitest';
import {proposalStatus} from '../../src/lib/proposal-status';
describe('proposal status',()=>{it('shows draft, email handoff and review progress',()=>{expect(proposalStatus(undefined,false)).toBe('Draft');expect(proposalStatus(undefined,true)).toBe('Proposal sent');expect(proposalStatus('PENDING',true)).toBe('Submitted for review');expect(proposalStatus('APPROVED',true)).toBe('Review approved');expect(proposalStatus('CHANGES_REQUESTED',true)).toBe('Changes requested')})});
