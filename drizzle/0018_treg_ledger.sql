-- Call-level Treg financial ledger + monthly reservation accounting.
--
-- BIGINT micro-USD throughout (integer, 1e-6 USD) — no floats, no rounding drift.
-- `location_id` is intentionally NOT a foreign key: financial history survives location deletion.
-- Estimate, reservation, actual provider charge and Artemis retail charge are recorded separately.
-- Idempotency: one row per (location, idempotency key); one settled charge per Treg call id.
CREATE TABLE IF NOT EXISTS treg_calls (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL,
  customer TEXT NOT NULL DEFAULT '',
  workspace TEXT NOT NULL DEFAULT '',
  feature TEXT NOT NULL DEFAULT '',
  capability TEXT NOT NULL DEFAULT '',
  endpoint TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL DEFAULT '',
  tier TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  idempotency_key TEXT NOT NULL DEFAULT '',
  call_id TEXT,
  estimate_micro BIGINT NOT NULL DEFAULT 0,
  reserved_micro BIGINT NOT NULL DEFAULT 0,
  actual_micro BIGINT NOT NULL DEFAULT 0,
  retail_micro BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  error TEXT NOT NULL DEFAULT '',
  result_json TEXT,
  created_at TEXT NOT NULL,
  settled_at TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS treg_calls_idem ON treg_calls(location_id, idempotency_key) WHERE idempotency_key <> '';
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS treg_calls_callid ON treg_calls(call_id) WHERE call_id IS NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS treg_calls_loc ON treg_calls(location_id, created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS treg_calls_status ON treg_calls(status);
--> statement-breakpoint
-- Concurrency-safe monthly reservations: reserved_micro + settled_micro per sub-account/month.
CREATE TABLE IF NOT EXISTS treg_spend (
  location_id TEXT NOT NULL,
  month TEXT NOT NULL,
  reserved_micro BIGINT NOT NULL DEFAULT 0,
  settled_micro BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (location_id, month)
);
