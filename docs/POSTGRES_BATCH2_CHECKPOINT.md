# PostgreSQL Batch 2 checkpoint

Experimental work on `codex/postgres-automation`, based on `b208ddd3d0df9180e5fbbaef52fe01158569aeb3`. This is not a product release; the running application continues to use SQLite. Do not update the product gitlink or merge this branch to main.

## Results

- `server/core/postgres.ts` now offers asynchronous Drizzle `SQL`-fragment `get`, `all`, `run`, `insert`, `update`, `tx`, and JSON text helpers, parameter binding, quoted identifiers, affected-row counts, configurable pool size and shutdown. Nested Drizzle transactions use savepoints. Errors from statement execution expose a sanitized message and, where available, SQLSTATE rather than SQL values. This interface is not a drop-in replacement for existing synchronous, string-and-`?` SQLite calls; callers and query dialects must be converted deliberately. Distributed cache and scheduler semantics remain unresolved.
- A restricted, transactional default applier added 14 missing literal defaults to imported `contacts` and 15 to `companies`, without overwriting existing defaults or changing existing rows. Their location foreign keys and most indexes were already present. `ix_contacts_recent` (expression) and `companies_loc_name` (`NOCASE`) still need PostgreSQL equivalents and behaviour/performance verification. Other defaults, FTS, triggers, constraints, collation, integer and JSON semantics remain incomplete.
- A rollback-only synthetic test exercised PostgreSQL insert, update, scope predicates, filtering, pagination, contact/company association, unique-association rejection, nested savepoints and rollback. It verifies `current_database()` and leaves no synthetic rows. It calls the database contract directly: **existing authentication, record permissions, API handlers, duplicate-contact handling and API response parity are not implemented or tested against PostgreSQL**. The tested SQLite API-key cross-location rejection remains an independent baseline result.
- Six manually written read-only PostgreSQL queries compared against the unchanged SQLite snapshot: all six matched for the selected contact/company searches, two offsets and nonexistent location scope. These are bounded cases, not complete SQL equivalence. Automatic SQL conversions proven executable: **0**; manually written representative queries executed and matched: **6**. More queries are exercised by the contract and transactional tests, but those are not counted as automatically converted application queries.
- `analyse-typescript.mjs` uses TypeScript symbols and resolved signatures within its selected scope. A three-file Contacts/Companies scan found 88 resolved database calls, 80 dependent functions (78 synchronous), 39 syntactically possible route or method callbacks and 4 transaction callbacks. The counts overlap; callers outside those three files, dynamic dispatch and `any` remain incomplete. `preview-async.mjs` produced one review-only transformed copy of `getContact`, including one awaited database call; **0 application functions and 0 application files were automatically converted or applied**. It deliberately does not propagate into callers or claim transaction, type, SQL or permission safety.
- A reusable `ServerDataTable` uses TanStack Table and Virtual with server-owned pagination and sorting, row selection, visibility and resizing controls, and loading/error states. Filtering remains caller-owned. It has an initial server-render test but has not passed interactive virtualization, keyboard-resizing, account-switch or accessibility tests and is not integrated into the approved Contacts/Companies layout. Existing React Query Contacts integration is unchanged. No new dependencies or worktree were installed.

## Verification and measured time

- Server TypeScript check passed. Web TypeScript has the same four baseline failures in `i18n/en/forms.ts` and `pages/Funnels.tsx`; no new component errors were reported.
- The focused PostgreSQL contract test passed in 84 ms; the synthetic imported-schema CRUD/rollback test passed in 43 ms. The existing auth unit suite passed 19 tests; one targeted SQLite cross-location API-key test passed, with the other ten cases intentionally skipped. Query-key cache and table server-render tests passed. The SQLGlot token test passed. These results do not establish PostgreSQL authentication or browser-level cache isolation.
- A timed three-file symbol analysis took 3,174 ms; the `getContact` review-only preview took 2,346 ms; six manually written read-only SQL comparisons took 70 ms inside the process. The batch began at approximately 14:57 UTC on 16 December and these measurements were recorded by 15:11 UTC. Development tasks overlapped and no independent per-package stopwatch was started, so exact implementation minutes per package are unavailable.
- The previously documented localisation test failure in an untouched billing string was not repeated. No broad parallel suite or re-import was run. Available disk was about 5.0 GiB at the last check.

## Remaining work and repeatability

The measured workload is **at least** the 88 resolved call sites and 80 dependent functions in the three-file sample, plus unscanned callers and authentication, record-access, event, schema and job dependencies. These counts are a review queue, not an elapsed-time estimate or proof that each requires a mechanical edit. The sample has produced zero verified application-function conversions, so extrapolating completion time from it would be misleading. The next useful throughput measurement is one real authenticated PostgreSQL route with its complete caller graph and tests, without a SQLite data fallback.

Run only against the existing isolated migration database and read-only snapshot. Keep generated previews and reports in ignored local storage:

```sh
node scripts/postgres-migration/analyse-typescript.mjs /absolute/private/report.json server/modules/contacts.ts server/modules/companies.ts server/services/contacts.ts
node scripts/postgres-migration/preview-async.mjs server/services/contacts.ts getContact /absolute/private/contacts-preview.ts
# Set PGHL_POSTGRES_TEST_URL and PGHL_SQLITE_SNAPSHOT privately first:
node --no-warnings --import tsx scripts/postgres-migration/compare-contact-company-reads.mjs
npx vitest run tests/postgres-contract.integration.test.ts
npx vitest run tests/postgres-representative-crud.integration.test.ts
npx vitest run tests/server-data-table.test.ts
```

`apply-representative-defaults.mjs` is limited to known literal defaults and refuses to overwrite existing PostgreSQL defaults; it requires an explicit isolated database, owner role, snapshot, schema and report path. Re-running reports existing defaults as quarantined rather than treating them as newly applied. It is not a general migration or permission to alter production.
