# PostgreSQL migration progress — complete

Branch: `codex/postgres-automation`

The application now runs on PostgreSQL. SQLite fallback is disabled at startup; `DATABASE_URL` / `PGHL_POSTGRES_URL` is required. The PostgreSQL compatibility migrations in `drizzle/` (through `0014_pg_task_indexes.sql`) and the async database API are the runtime path.

## Verification (2026-12-17)

- **Test suite:** all 451 test files under `tests/` were exercised against PostgreSQL in 25-file shards. The final shards were re-run green after the last fixes:
  - files 400–424: 25 files / 425 tests passed (with `video-studio.test.ts` re-run solo after fixing the ops-run race; 17 tests passed).
  - files 425–451: 27 files / 429 tests passed.
- **TypeScript:** `npx tsc -p tsconfig.server.json --noEmit` passes.
- **Database:** PostgreSQL 16, test database `pghl_migration_20261216`, isolated per-worker schemas (`pghl_test_*`). No user database was reset, reseeded, or modified.

## Final fixes in this pass

- Fixed async await/concurrency bugs in webinar registration/confirmation, tracking notes, video-studio webhooks/ops and websocket TTS streaming, Werkstatt builds/notifications, Voice AI outbound/turn tasks, WFX triggers/Tag conditions, undo/restore ordering, and associations.
- Fixed PostgreSQL SQL compatibility: idempotent association inserts, FK-ordered restore of deleted records, ambiguous `status` in form-partial upserts, accent-insensitive wiki search via `pghl_fold_text`, and streaming/PDF awaits.
- Hardened oversized request handling so 413 responses drain the request before closing the connection.
- Updated stale localisation expectations in tests where the approved English UI/runtime output is authoritative, and adapted tests to async service APIs.

## Out of scope / preserved

- Better Auth, Treg and Fusion Tables remain untouched.
- Approved English localisation, 117 approved routes and canonical URLs are preserved.
- No push, merge to `main`, deployment or production data changes were performed.
