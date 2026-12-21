CREATE TABLE IF NOT EXISTS draws (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  participant_count INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  draw_id TEXT NOT NULL REFERENCES draws(id),
  name TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  recipient_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_participants_token ON participants(token);
