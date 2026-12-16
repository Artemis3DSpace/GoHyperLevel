# Batch 5 progress — incomplete

The two-store authentication option from Batch 4 is retired and is rejected at startup. The separate earlier Contacts reader still uses SQLite for authentication and policies and PostgreSQL for Contacts reads; it is not a PostgreSQL-only runtime.

The live SQLite request-authentication code now uses an asynchronous authentication service with an explicit store. SQLite and PostgreSQL implementations cover session and API-key lookup, current user and location lookup, API-key last-used updates, and session revocation. The existing SQLite logout endpoint uses the store's revocation operation. Existing guards, response filters, and read/write hooks now support asynchronous implementations and are awaited in order.

A transaction-rolled-back PostgreSQL integration test exercises the PostgreSQL store with synthetic users that exist only in PostgreSQL, including session expiry and revocation, permission changes, cross-location rejection, CSRF checks and API keys. This is a service-level test, not PostgreSQL login or an application workflow. A separate HTTP test exercises existing SQLite logout, CSRF rejection, and asynchronous guard/filter ordering.

PostgreSQL-only routes are not enabled: the existing login policy, password flow, second factor, location and permission guards, record-access route wrappers, response filters, session hooks and audit hooks still depend on SQLite. Login, PostgreSQL-backed logout and current-user endpoints, Contacts and Companies CRUD, browser verification, and TanStack table integration remain outstanding. Converting just identity lookup while leaving those dependencies in place would not meet the security requirements.

The default application still authenticates through SQLite. The prior hybrid Contacts reader retains SQLite access for authentication, guards and policies. No PostgreSQL-only HTTP workflow was claimed or verified.

Verification: server TypeScript compilation passed; existing authentication suite 27 passed; API-key suite 6 passed; record-access suite 21 passed; PostgreSQL store and SQLite logout/async-hook tests passed. The full security suite did not pass: one run had 33 passes and one oversized-request `EPIPE`; a second had 32 passes and two `EPIPE` failures. The MCP case passed alone once and also reproduced with the prior commit's request pipeline; the body-limit case passed in that prior-pipeline comparison. The connection errors remain unresolved and the full security suite cannot be reported as passing.
