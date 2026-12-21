-- Per-sub-account Treg paid-call metering (spend governance for many customers).
-- The per-call ceiling is only a safety cap; the monthly budget below is the real control.
CREATE TABLE IF NOT EXISTS treg_usage (
  location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0,
  cost_micros INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (location_id, day)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS treg_usage_loc ON treg_usage(location_id, day);
