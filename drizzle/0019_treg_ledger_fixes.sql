-- Additive corrections to the Treg ledger (no data removed; existing rows keep NULL/0 defaults).
--   fingerprint    — binds an idempotency key to the original operation (capability + params)
--   attempts       — reconciliation attempts for interrupted calls
--   is_async       — async/reserved calls settle later via GET /calls/<id>
--   quarantined_at — unresolved charges kept for administrator reconciliation
ALTER TABLE treg_calls ADD COLUMN IF NOT EXISTS fingerprint TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE treg_calls ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE treg_calls ADD COLUMN IF NOT EXISTS is_async INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE treg_calls ADD COLUMN IF NOT EXISTS quarantined_at TEXT;
