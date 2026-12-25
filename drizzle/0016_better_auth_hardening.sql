-- Better Auth hardening: link legacy GoHyperLevel mirror sessions to Better Auth
-- sessions so individual revocation and password changes cover both stores.
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS ba_session_id TEXT;
CREATE INDEX IF NOT EXISTS sessions_ba_session_id_idx ON sessions(ba_session_id);
