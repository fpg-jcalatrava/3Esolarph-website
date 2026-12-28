CREATE TABLE IF NOT EXISTS inquiry_outbox (
  reference TEXT PRIMARY KEY REFERENCES inquiries(reference),
  payload_json TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  delivered_at TEXT
);
CREATE INDEX IF NOT EXISTS inquiry_outbox_state_created_idx ON inquiry_outbox(state, created_at);
