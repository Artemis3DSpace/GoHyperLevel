# Batch 3: experimental PostgreSQL Contacts read

The existing `GET /api/contacts` endpoint can use PostgreSQL in an explicitly configured, loopback-only **hybrid experiment**. Authentication, sessions, location membership, guards, record-access policy resolution, field masking, audit hooks and every other application area still use SQLite. This is not production-ready PostgreSQL authentication or a complete migration. Never use it with the active product database or in production.

Set `PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_URL` privately to the existing local `pghl_migration_*` PostgreSQL database and set `PGHL_EXPERIMENTAL_CONTACTS_SCHEMA` to its `migration_*` schema. Use a separate local SQLite identity/data copy and disable scheduled jobs. Startup rejects production mode, non-loopback app binds or base URLs, proxy/cloud mode, non-local PostgreSQL hosts and non-migration database names. Without the experimental URL, the original SQLite route remains unchanged. The PostgreSQL pool closes with the application.

The experimental list supports location scope, own/team visibility, hidden-field masking, search, tags, excluded tags, follow-up hide/waiting/due, built-in sorts, pagination, and the existing `{total, contacts}` shape. Unrecognised filters, extension predicates and unsupported sorts are rejected rather than omitted. `GET /api/contacts` adds `x-pghl-contacts-source: postgresql-experimental` after both queries succeed. PostgreSQL errors do not fall back to SQLite. All other `/api/contacts` operations return 501 in this mode to prevent accidental SQLite writes or misleading detail reads. Other routes still operate on SQLite and are not migrated.

The focused integration test starts the real application with an in-memory SQLite identity store, inserts synthetic PostgreSQL fixtures inside a rolled-back transaction and exercises real HTTP authentication, unauthenticated rejection, location switching, cross-location rejection, own/team visibility, hidden-email masking, supported filters, pagination, sort, baseline response parity, a PostgreSQL-only change, unsupported operations and a failed PostgreSQL connection. It counted 16 PostgreSQL queries across eight successful endpoint calls. The deliberate connection failure logs a sanitized PostgreSQL error. Run sequentially with `PGHL_POSTGRES_TEST_URL` pointing to the isolated migration database:

```sh
npx tsc -p tsconfig.server.json --noEmit
npx vitest run tests/experimental-pg-contacts.integration.test.ts
```

The existing Contacts browser page was checked against the isolated runtime: list, search, sorting and pagination worked, and a separate HTTP check confirmed the PostgreSQL source header. The existing TanStack Query list is used; `ServerDataTable` is not integrated and its virtualisation, resizing, selection and accessibility remain unverified.

The implementation and checks ran from 15:46:27 to 15:58:54 UTC on 16 December 2026 (12 minutes 27 seconds elapsed; checkpointing followed). One existing route handler was modified and one PostgreSQL reader was implemented by hand; zero application functions were automatically transformed. PostgreSQL authentication, permission storage, contact writes, companies, associations, duplicate handling, events, audit parity and broader filtering require conversion and testing before a full PostgreSQL workflow can be claimed.
