# Batch 4: historical Contacts authentication checkpoint

**Retired in Batch 5:** the two-store authentication flag is rejected at startup. The description below records the previous experiment, not a supported runtime mode.

This checkpoint does **not** provide a PostgreSQL-only application. It adds an optional, local-only authentication intersection for the experimental PostgreSQL Contacts listing. Enable `PGHL_EXPERIMENTAL_CONTACTS_POSTGRES_AUTH=1` alongside the existing experimental Contacts PostgreSQL URL and schema settings. The mode requires a loopback host, disables guest access, and refuses production, cloud, and proxy configurations.

A request must authenticate successfully against SQLite and have a matching, valid PostgreSQL session or API key and principal. Location, role, permissions, API-key restrictions, and expiry are checked against both stores. PostgreSQL API-key usage is updated in PostgreSQL; SQLite authentication and other existing hooks remain dependencies. PostgreSQL and SQLite Contacts visibility scopes and field masks are both enforced. Invalid PostgreSQL policy data fails closed. Other bearer authentication providers are unavailable in this mode.

Only `GET /api/contacts` is available in this mode. Login, logout, `/api/me`, mutations, Companies, and other API routes return 501. This mode cannot support the normal browser workflow. Authentication and policy checks across the two stores are not an atomic snapshot, so this experiment is not suitable for deployment. The default application and previous PostgreSQL Contacts experiment retain their existing behaviour when the new flag is absent.

## Verification

Sequential targeted checks: TypeScript server compilation passed; the experimental PostgreSQL authentication integration test passed, exercising 24 authentication and 22 Contacts/policy PostgreSQL statements; the existing experimental PostgreSQL Contacts integration test passed; the existing SQLite authentication suite passed 27 tests; and the existing record-access suite passed 21 tests. The Contacts test deliberately exercises a database outage, which produces an expected error log. Two earlier individually filtered record-access tests failed because they depended on state established by other tests in their file; running the complete test file passed.

The new integration test covers session expiry, unauthenticated and cross-location rejection, API-key restrictions and mismatches, own and team visibility, intersection of differing store policies, field masking, malformed policy rejection, and rejection of guest mode. PostgreSQL login/logout, CSRF and session mutations, central permission guards beyond the Contacts listing, Contacts mutations and details, Companies, TanStack integration, and real browser verification remain outstanding. No database import or storage cleanup was performed.
