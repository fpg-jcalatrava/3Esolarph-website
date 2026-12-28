import { describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { costingActionSchema, readCosting, writeCosting } from '../src/lib/costing-storage';

function fixture() {
  const db = new Database(':memory:');
  const migration = readFileSync('migrations/002-costing-storage.sql','utf8');
  db.exec(migration); db.exec(migration);
  const html = readFileSync('private/costing/calculator-v2.1.7.html','utf8');
  const script = html.slice(html.indexOf('<script>') + 8,html.lastIndexOf('</script>'));
  const elements:Record<string,{value:string;innerHTML:string;textContent:string}> = {};
  const context = vm.createContext({ document:{getElementById:(id:string) => elements[id] ??= {value:'',innerHTML:'',textContent:''}}, Intl,Math,Number,String,Set,Array,Object,JSON,Error });
  vm.runInContext(script,context);
  const snapshot = JSON.parse(vm.runInContext("JSON.stringify({data,groups,cfg,comm,over,project:'Home 1',customer:'Client A',site:'Manila'})",context));
  return {db,snapshot};
}
function action(input:unknown) { return costingActionSchema.parse(input); }

describe('shared costing storage', () => {
  it('stores the original catalog and rejects stale master updates', () => {
    const {db,snapshot} = fixture();
    expect(readCosting(db,'master')).toMatchObject({catalog:null,revision:0});
    expect(writeCosting(db,action({action:'save-master',revision:0,catalog:snapshot.data}))).toEqual({revision:1});
    expect(writeCosting(db,action({action:'save-master',revision:0,catalog:snapshot.data}))).toBeNull();
    expect(readCosting(db,'master')).toMatchObject({revision:1,catalog:{release:'2.1.7'}});
    db.close();
  });
  it('preserves a project pricing snapshot when the shared master changes', () => {
    const {db,snapshot} = fixture();
    const saved = writeCosting(db,action({action:'save-project',snapshot})) as {id:string;revision:number};
    const before = JSON.stringify(snapshot.data.prices);
    snapshot.data.prices[0].price = 99999;
    writeCosting(db,action({action:'save-master',revision:0,catalog:snapshot.data}));
    const project = readCosting(db,'project',saved.id) as {snapshot:{data:{prices:unknown}};revision:number};
    expect(JSON.stringify(project.snapshot.data.prices)).toBe(before);
    expect(readCosting(db,'projects')).toMatchObject({projects:[{id:saved.id,projectName:'Home 1',customerName:'Client A'}]});
    expect(writeCosting(db,action({action:'save-project',id:saved.id,revision:1,snapshot}))).toEqual({id:saved.id,revision:2});
    expect(writeCosting(db,action({action:'save-project',id:saved.id,revision:1,snapshot}))).toBeNull();
    expect((readCosting(db,'project',saved.id) as {revision:number}).revision).toBe(2);
    db.close();
  });
  it('rejects malformed prices and missing component references', () => {
    const {db,snapshot} = fixture();
    snapshot.data.prices[0].price = -1;
    expect(costingActionSchema.safeParse({action:'save-master',revision:0,catalog:snapshot.data}).success).toBe(false);
    snapshot.data.prices[0].price = 1;
    snapshot.groups[0].id = 'missing';
    expect(costingActionSchema.safeParse({action:'save-project',snapshot}).success).toBe(false);
    db.close();
  });
});
