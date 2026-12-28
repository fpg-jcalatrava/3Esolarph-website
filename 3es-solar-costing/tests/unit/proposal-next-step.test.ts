import {describe,it,expect} from 'vitest';
import {proposalNextStep,proposalIsCurrent} from '../../src/lib/proposal-next-step';
describe('customer proposal next step',()=>{
 it('prompts preparation before a proposal exists',()=>{expect(proposalNextStep(undefined,new Set()).state).toBe('prepare')});
 it('prompts sending a proposal not yet accepted by the mail server',()=>{expect(proposalNextStep({id:'new',reference:'QT-NEW'},new Set(['old'])).state).toBe('send')});
 it('marks the latest proposal accepted only when its own email was accepted',()=>{expect(proposalNextStep({id:'new',reference:'QT-NEW'},new Set(['new'])).state).toBe('sent')});
 it('asks for an updated proposal when only an older revision has one',()=>{const next=proposalNextStep(undefined,new Set(['old']),true);expect(next.state).toBe('prepare');expect(next.button).toBe('Create Updated Proposal')});
 it('recognizes proposals from older revisions as stale',()=>{expect(proposalIsCurrent('r1','r2')).toBe(false);expect(proposalIsCurrent('r2','r2')).toBe(true);expect(proposalIsCurrent('r1',undefined)).toBe(false)});
});
