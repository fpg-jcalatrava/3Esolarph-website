import {describe,it,expect} from 'vitest';
import {projectListPage} from '../../src/lib/project-list';
const records=Array.from({length:13},(_,i)=>({reference:`QT-${String(i).padStart(2,'0')}`,name:`Project ${i}`,client:i===4?'Jane Smith':'Other',status:i===4?'Submitted for review':'Draft',requestedBy:i===4?'agent@example.com':'',date:new Date(2026,0,i+1)}));
describe('project list',()=>{
 it('searches client, status and requester without case sensitivity',()=>{for(const term of ['jane','REVIEW','AGENT@EXAMPLE'])expect(projectListPage(records,term,'newest',1).items.map(r=>r.reference)).toEqual(['QT-04'])});
 it('sorts and paginates the complete filtered results',()=>{const result=projectListPage(records,'','oldest',2);expect(result.visible.map(r=>r.reference)).toEqual(['QT-10','QT-11','QT-12']);expect(result.pages).toBe(2)});
 it('clamps invalid and out of range pages',()=>{expect(projectListPage(records,'','newest',-1).page).toBe(1);expect(projectListPage(records,'','newest',999).page).toBe(2)});
});
