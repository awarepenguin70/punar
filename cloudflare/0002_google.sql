CREATE TABLE IF NOT EXISTS google_sessions (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS google_expiry ON google_sessions(expires);
