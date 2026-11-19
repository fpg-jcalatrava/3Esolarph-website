/* eslint-disable @typescript-eslint/no-require-imports */
const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dbPath = process.env.DATABASE_PATH || '/app/data/3esolar.db';
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma('busy_timeout = 10000');
db.pragma('foreign_keys = ON');
const dir = '/app/migrations';
const files = fs.readdirSync(dir).filter(f => /^\d+-.+\.sql$/.test(f)).sort();
db.transaction(() => {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
  const lookup = db.prepare('SELECT checksum FROM schema_migrations WHERE name = ?');
  const record = db.prepare('INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)');
  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const checksum = crypto.createHash('sha256').update(sql).digest('hex');
    const previous = lookup.get(file);
    if (previous) { if (previous.checksum !== checksum) throw new Error(`Migration checksum changed: ${file}`); continue; }
    db.exec(sql);
    record.run(file, checksum);
    console.log(`Applied ${file}`);
  }
  const required = { solar_packages: ['id','name','slug','inverter_kw','panels','panel_watts','batteries','battery_ah','price_centavos','description','published','display_order'], inquiries: ['id','reference','name','email','phone','address','city','province','property_type','monthly_bill','package_id','message','status','created_at'], admin_users: ['id','email','password_hash'], sessions: ['id','admin_id','expires_at'] };
  for (const [table, columns] of Object.entries(required)) {
    const actual = new Set(db.pragma(`table_info(${table})`).map(column => column.name));
    for (const column of columns) if (!actual.has(column)) throw new Error(`Incompatible schema: ${table}.${column} is missing`);
  }
}).immediate();
console.log('Database migrations are current.');
db.close();
