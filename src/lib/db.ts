import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const path = process.env.DATABASE_PATH || './data/3esolar.db';
mkdirSync(dirname(path), { recursive: true });
const db = new Database(path);
db.pragma('busy_timeout = 10000'); db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON');
db.exec(`CREATE TABLE IF NOT EXISTS solar_packages (id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, inverter_kw REAL NOT NULL, panels INTEGER NOT NULL, panel_watts INTEGER NOT NULL, batteries INTEGER NOT NULL, battery_ah INTEGER NOT NULL, price_centavos INTEGER NOT NULL, description TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 1, display_order INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS inquiries (id INTEGER PRIMARY KEY, reference TEXT UNIQUE NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL, province TEXT NOT NULL, property_type TEXT NOT NULL, monthly_bill TEXT, package_id INTEGER REFERENCES solar_packages(id), message TEXT, status TEXT NOT NULL DEFAULT 'NEW', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS costing_master (id INTEGER PRIMARY KEY CHECK (id = 1), catalog_json TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS costing_projects (id TEXT PRIMARY KEY, project_name TEXT NOT NULL, customer_name TEXT NOT NULL DEFAULT '', snapshot_json TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS costing_projects_updated_idx ON costing_projects(updated_at DESC);
CREATE TABLE IF NOT EXISTS inquiry_outbox (reference TEXT PRIMARY KEY REFERENCES inquiries(reference), payload_json TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, delivered_at TEXT);
CREATE INDEX IF NOT EXISTS inquiry_outbox_state_created_idx ON inquiry_outbox(state, created_at);`);
db.transaction(() => { const count = db.prepare('SELECT count(*) AS n FROM solar_packages').get() as {n:number};
if (!count.n) { const insert=db.prepare('INSERT INTO solar_packages (name,slug,inverter_kw,panels,panel_watts,batteries,battery_ah,price_centavos,description,display_order) VALUES (?,?,?,?,?,?,?,?,?,?)'); const rows=[['6kW Hybrid','6kw-hybrid',6,10,620,1,314,35000000],['8kW Hybrid','8kw-hybrid',8,14,620,1,314,43000000],['10kW Hybrid','10kw-hybrid',10,18,620,1,314,49000000],['10kW Hybrid Plus','10kw-hybrid-plus',10,18,620,2,314,64500000],['12kW Hybrid','12kw-hybrid',12,24,620,1,314,55500000],['12kW Hybrid Plus','12kw-hybrid-plus',12,24,620,2,314,69500000]]; rows.forEach((row,i)=>insert.run(...row,'A hybrid solar package configured for an assessment-led installation.',i)); } }).immediate();
export type Package = {id:number; name:string; slug:string; inverter_kw:number; panels:number; panel_watts:number; batteries:number; battery_ah:number; price_centavos:number; description:string; published:number; display_order:number};
export function packages(){return db.prepare('SELECT * FROM solar_packages WHERE published=1 ORDER BY display_order').all() as Package[]}
export function money(cents:number){return new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:0}).format(cents/100)}
export default db;
