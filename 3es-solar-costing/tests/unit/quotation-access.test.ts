import {describe,it,expect} from 'vitest';
import {canAccessQuotation} from '../../src/lib/quotation-access';
describe('quotation access',()=>{
 const agent={id:'agent-1',role:'AGENT' as const};
 it('allows an agent to access only their own initial proposal',()=>{
  expect(canAccessQuotation(agent,{stage:'INITIAL',project:{createdById:'agent-1'}})).toBe(true);
  expect(canAccessQuotation(agent,{stage:'INITIAL',project:{createdById:'agent-2'}})).toBe(false);
  expect(canAccessQuotation(agent,{stage:'FINAL',project:{createdById:'agent-1'}})).toBe(false);
 });
 it('allows an administrator to access either stage',()=>expect(canAccessQuotation({id:'admin',role:'ADMIN'},{stage:'FINAL',project:{createdById:'agent-1'}})).toBe(true));
});
