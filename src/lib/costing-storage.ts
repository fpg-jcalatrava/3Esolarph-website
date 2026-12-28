import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import { z } from 'zod';

const catalogSchema = z.object({
  version: z.union([z.literal(2), z.literal(2.1)]),
  components: z.array(z.object({ id: z.string().regex(/^[-_a-zA-Z0-9]+$/).max(100) }).passthrough()).min(1).max(1000),
  prices: z.array(z.object({ id: z.string().max(100), price: z.union([z.number().finite().min(0).max(100000000), z.null()]), status: z.string().max(100) }).passthrough()).max(3000),
  templates: z.array(z.unknown()).max(1000),
  rules: z.record(z.string(), z.unknown()),
}).passthrough().superRefine((data, ctx) => {
  const ids = new Set(data.components.map(component => component.id));
  if (ids.size !== data.components.length || !ids.has('battery_gw')) ctx.addIssue({ code: 'custom', message: 'Invalid or incompatible component catalog.' });
  if (data.prices.some(price => !ids.has(price.id))) ctx.addIssue({ code: 'custom', message: 'A price refers to an unknown component.' });
});
const snapshotSchema = z.object({
  data: catalogSchema,
  groups: z.array(z.object({ id: z.string().max(100), qty: z.number().int().min(1).max(1000) }).passthrough()).min(1).max(100),
  cfg: z.object({ panel: z.string().max(100), battery: z.string().max(100) }).passthrough(),
  comm: z.record(z.string(), z.unknown()),
  over: z.record(z.string(), z.unknown()),
  project: z.string().max(200), customer: z.string().max(200), site: z.string().max(1000),
}).passthrough().superRefine((snapshot, ctx) => {
  const ids = new Set(snapshot.data.components.map(c => c.id));
  if (snapshot.groups.some(group => !ids.has(group.id)) || !ids.has(snapshot.cfg.panel) || !ids.has(snapshot.cfg.battery)) ctx.addIssue({ code:'custom', message:'Project refers to a missing component.' });
});
export const costingActionSchema = z.discriminatedUnion('action', [
  z.object({ action:z.literal('save-master'), revision:z.number().int().min(0), catalog:catalogSchema }),
  z.object({ action:z.literal('save-project'), id:z.string().uuid().optional(), revision:z.number().int().positive().optional(), snapshot:snapshotSchema }),
]);
export type CostingAction = z.infer<typeof costingActionSchema>;
type Master = { catalog_json:string; revision:number; updated_at:string };
type Project = { id:string; project_name:string; customer_name:string; snapshot_json:string; revision:number; created_at:string; updated_at:string };

export function readCosting(db: Database.Database, type: string, id?: string) {
  if (type === 'master') {
    const row = db.prepare('SELECT catalog_json, revision, updated_at FROM costing_master WHERE id = 1').get() as Master | undefined;
    return row ? { catalog:JSON.parse(row.catalog_json), revision:row.revision, updatedAt:row.updated_at } : { catalog:null, revision:0, updatedAt:null };
  }
  if (type === 'projects') return { projects: db.prepare('SELECT id, project_name AS projectName, customer_name AS customerName, revision, created_at AS createdAt, updated_at AS updatedAt FROM costing_projects ORDER BY updated_at DESC, rowid DESC LIMIT 500').all() };
  if (type === 'project' && id && z.string().uuid().safeParse(id).success) {
    const row = db.prepare('SELECT * FROM costing_projects WHERE id=?').get(id) as Project | undefined;
    return row ? { id:row.id, revision:row.revision, snapshot:JSON.parse(row.snapshot_json), updatedAt:row.updated_at } : null;
  }
  throw new Error('Invalid request');
}

/** Optimistic revisions prevent silent overwrites by another administrator or browser tab. */
export function writeCosting(db: Database.Database, action: CostingAction) {
  if (action.action === 'save-master') {
    return db.transaction(() => {
      const existing = db.prepare('SELECT revision FROM costing_master WHERE id=1').get() as { revision:number } | undefined;
      if ((existing?.revision ?? 0) !== action.revision) return null;
      const revision = action.revision + 1;
      db.prepare('INSERT INTO costing_master(id,catalog_json,revision,updated_at) VALUES(1,?,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET catalog_json=excluded.catalog_json,revision=excluded.revision,updated_at=CURRENT_TIMESTAMP').run(JSON.stringify(action.catalog), revision);
      return { revision };
    }).immediate();
  }
  const snapshot = action.snapshot;
  const name = snapshot.project.trim() || 'Untitled project';
  const customer = snapshot.customer.trim();
  return db.transaction(() => {
    if (!action.id) {
      const id = randomUUID();
      db.prepare('INSERT INTO costing_projects(id,project_name,customer_name,snapshot_json) VALUES(?,?,?,?)').run(id,name,customer,JSON.stringify(snapshot));
      return { id, revision:1 };
    }
    if (!action.revision) return null;
    const result = db.prepare('UPDATE costing_projects SET project_name=?,customer_name=?,snapshot_json=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=?').run(name,customer,JSON.stringify(snapshot),action.id,action.revision);
    return result.changes ? { id:action.id, revision:action.revision + 1 } : null;
  }).immediate();
}
