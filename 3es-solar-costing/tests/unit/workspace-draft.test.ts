import {afterEach,describe,expect,it,vi} from 'vitest';
import {draftKey,readDraft,writeDraft} from '../../src/lib/workspace-draft';
describe('session workspace drafts',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('scopes planner and calculator data to the current user and tab storage',()=>{const store=new Map<string,string>();vi.stubGlobal('sessionStorage',{getItem:(key:string)=>store.get(key)??null,setItem:(key:string,value:string)=>store.set(key,value)});const key=draftKey('agent1','agent-calculator');writeDraft(key,{query:'panels=16'});expect(readDraft(key)).toEqual({query:'panels=16'});expect(readDraft(draftKey('agent2','agent-calculator'))).toBeUndefined();expect(readDraft(draftKey('agent1','solar-planner'))).toBeUndefined();});
 it('continues to work when browser storage is blocked',()=>{vi.stubGlobal('sessionStorage',{getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('blocked')}});expect(readDraft('x')).toBeUndefined();expect(()=>writeDraft('x',{})).not.toThrow();});
});
