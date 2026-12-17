# PostgreSQL automation benchmark — 16 December 2026

Experimental feature branch; not a release and not connected to the running application. Baseline is the approved `f2b42c24b3fd93af03671d46c9c415c2e28edcc6` plus the reviewed instructions commit `47ed9500d1f1fd1d20251bafd54f3a3c0835576`. Do not adopt this branch in a product or run these tools against production.

## Observed results

- The read-only snapshot inventory found 688 ordinary tables, 3 FTS virtual tables, 16 FTS shadow tables and 2 SQLite internal tables; 2,253 schema objects overall. It identified 265 `migrations` property declarations, 3 direct `DatabaseSync` constructors, and 8,685 syntactically matched database calls. The AST analysis records candidate database functions and callers, but does not resolve TypeScript symbols, aliases or the complete call graph.
- Its preliminary A/B/C/D SQL classifications were 6,416 / 222 / 132 / 659. These are **heuristic call-site categories**, not proven conversions. SQLGlot 30.40.0 produced parsed translation candidates for 6,785 static SQL call sites and sent 1 for review; 6,474 candidates had positional placeholders numbered using lexer tokens. Parsing is not proof of equivalent execution, and no translated application query was deployed or automatically executed. Dynamic SQL, `INSERT OR REPLACE`, search, JSON, dates, collations, mutations and transaction semantics need independent review. The token test covers quoted question marks and rejects SQLite numbered parameters.
- An isolated PostgreSQL 16.14 database with a non-login, non-superuser owner role imported all 688 ordinary tables and 93,456 rows. Every table matched row counts and a normalized, order-independent in-memory row-digest comparison; scalar normalization compares string representations and cannot prove type or query semantics. All 997 declared foreign-key relationships had no orphans; 997 PostgreSQL foreign keys were created and validated. Of 825 non-primary indexes, 763 were created and 62 partial, expression or non-binary-collation indexes were quarantined. No source rows or row digests are emitted in the reports.
- FTS, its shadow tables, triggers, defaults, CHECK constraints, SQLite affinity differences, deferrability and index semantics are not fully converted. The importer is experimental: it does not recreate defaults or CHECK constraints and a successful count/value comparison does not imply a usable application. Foreign keys with `SET DEFAULT` require special review because defaults are absent. The constraints script records failures individually; do not treat its result as production DDL.
- Drizzle Kit introspected the resulting schema: 688 tables, 7,108 columns, 763 indexes and 997 foreign keys. Its generated files are local ignored artifacts, deliberately not a canonical migration or committed schema: they describe an incomplete experimental schema and use its temporary schema name. No destructive `drizzle-kit push` was used.
- Installed versions: `drizzle-orm` 0.45.4, `drizzle-kit` 0.31.11, `postgres` 4.3.0, React Query 5.108.7, React Table 9.3.1 and React Virtual 3.15.1. Existing locked dependency versions were unchanged. `pgloader` was not installed; a Homebrew metadata check was blocked by sandbox cache permissions, so the snapshot importer was used. SQLGlot is in a temporary isolated Python environment, not a project dependency.
- The async Drizzle/Postgres contract is separate from the existing application. A real local PostgreSQL probe passed parameter binding, a scoped query, and transaction rollback. It does **not** implement the application authentication/permission stack or establish end-to-end PostgreSQL compatibility. No production source files were automatically transformed from synchronous database calls; 0 automatic application transformations and no PostgreSQL-backed Contacts/Companies workflow are claimed.
- A scoped React Query provider and Contacts list integration use the existing API wrapper. Cache instances are replaced by user/location and cleared on logout; existing successful writes invalidate active queries. The existing Contacts page loaded and its search filter returned the expected empty state in a separate loopback instance using a backup copy and disabled scheduler. React Table and Virtual are installed, but the reusable table/virtual component, mutation race testing and full cache-isolation browser tests remain outstanding.

## Checks and limitations

- Server and scripts TypeScript checks passed. Web TypeScript reported four errors, identical in the untouched baseline: three duplicate properties in `web/src/i18n/en/forms.ts` and one unused variable in `web/src/pages/Funnels.tsx`.
- The existing authentication suite passed 27 tests under local loopback access. The broad tenant-isolation suite was stopped before completion when disk availability temporarily dropped; do not infer a pass. The new cache-key test passed.
- Vite built successfully. The targeted localisation suite had 63 passing tests and one failure on a billing string in unchanged `InvoiceSettings.tsx`; it was not modified. The parent inventory gate was not a test of this feature branch's UI.
- Initial restricted sandbox runs of the networked auth tests failed with loopback `EPERM`; the rerun had local access. The UI test server was stopped after the check. Runtime migration experiments did not modify the active product SQLite database.
- Work occurred roughly 14:27–14:43 UTC, with overlapping phases; per-phase timers were not captured, so individual phase times cannot honestly be reconstructed. Worktree including dependencies measured 295 MiB, the isolated database 74 MiB before final introspection, SQLite source and UI copies 41 MiB each, SQLGlot environment 22 MiB, plus temporary test artifacts and caches. Available space fluctuated from 6.1 GiB initially to 2.1 GiB while tests ran, then 4.1 GiB after stopping them. Avoid heavy tests until capacity is improved.

Throughput is measured for one snapshot transfer, not for the async application conversion. The evidence does not support a defensible total completion estimate yet; the critical next measurement is a real authenticated, location-scoped Contacts and Companies vertical slice with existing permission and response semantics, plus completed security and regression tests.

## Repeatable commands

Use a new, disposable, isolated database and non-login role; create each destination schema only once. Make and integrity-check a consistent snapshot first. Reports and generated schemas can expose schema details; keep them local and out of Git. Never pass the active SQLite file as the snapshot or point these commands at an existing product database. The sample role and database were created separately and revoked from `PUBLIC`.

```sh
SNAPSHOT=/absolute/path/to/pghl-migration-source.db
REPORT_DIR=/absolute/path/to/private-reports
export PGHL_MIGRATION_DATABASE=pghl_migration_20261216
export PGHL_MIGRATION_ROLE=pghl_migration_20261216
node --no-warnings scripts/postgres-migration/inventory.mjs "$SNAPSHOT" "$REPORT_DIR/inventory.json"
python scripts/postgres-migration/translate.py "$REPORT_DIR/inventory.json" "$REPORT_DIR/sql.json"
python scripts/postgres-migration/test_translate.py
node --no-warnings scripts/postgres-migration/import.mjs "$SNAPSHOT" migration_new_run "$REPORT_DIR/import.json"
node --no-warnings scripts/postgres-migration/reconcile.mjs "$SNAPSHOT" migration_new_run "$REPORT_DIR/relationships.json"
node --no-warnings scripts/postgres-migration/constraints.mjs "$SNAPSHOT" migration_new_run "$REPORT_DIR/constraints.json"
node --no-warnings scripts/postgres-migration/compare-values.mjs "$SNAPSHOT" migration_new_run "$REPORT_DIR/import.json" "$REPORT_DIR/values.json"
# Configure PGHL_POSTGRES_URL privately, then set PGHL_POSTGRES_SCHEMA=migration_new_run
# and PGHL_DRIZZLE_OUT to an ignored output directory before: npx drizzle-kit pull --config drizzle.config.ts
```

The importer refuses an existing target schema; repeated runs require a fresh schema. The constraint script is designed to be rerun on the same experimental schema, but existing PostgreSQL objects still require semantic verification. Inventory and translation reports can be regenerated; they do not execute generated SQL. For a safe application conversion, implement and verify transaction ownership, event ordering, permissions, JSON and FTS, cache invalidation across processes, job scheduling, backup/recovery and deployment before adopting a core revision.
