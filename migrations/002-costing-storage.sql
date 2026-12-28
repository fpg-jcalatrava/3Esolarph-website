CREATE TABLE IF NOT EXISTS costing_master (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  catalog_json TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS costing_projects (
  id TEXT PRIMARY KEY,
  project_name TEXT NOT NULL,
  customer_name TEXT NOT NULL DEFAULT '',
  snapshot_json TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS costing_projects_updated_idx ON costing_projects(updated_at DESC);
