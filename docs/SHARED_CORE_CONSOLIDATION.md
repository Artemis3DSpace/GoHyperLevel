# Shared-core consolidation (PostgreSQL + Better Auth)

**Status:** tested integration candidate, stopped for owner review before any parent submodule pin
update or shared-core release/tag.

## Candidate
| | |
|---|---|
| Repository | `Artemis3DSpace/GoHyperLevel` |
| Branch | `codex/shared-core-consolidation` |
| Commit | `cfc9cdd` |
| Base | `4e39f7f` (`codex/better-auth`, 2 commits ahead of `e29d159`) |
| Lineage | `4e39f7f` → `ca8e405` → `e29d159` (GTM) → `01ed882` (PostgreSQL core) |

The Better Auth head is the integration candidate because it already contains the combined
PostgreSQL/GTM work (`e29d159`) plus the Better Auth runtime and the `0016` hardening.

## Reconciliations from `c90f882` (`GoHyperLevel-English` `codex/postgres-automation`)
`c90f882` = `01ed882` + `ec750e2` (re-verification docs) + `c90f882` (guest personas). Only the
guest/config guard was reconciled — the rest is docs:

- `server/services/local-guest.ts` — selectable loopback personas (`PGHL_LOCAL_GUEST_EMAILS`,
  `?pghl_as=<alias|email>`, remembered in a cookie). Still loopback-only and off by default.
- `server/config.ts`, `server/core/app.ts` — `localGuestEmails` config field.
- `.env.example` — documented `PGHL_LOCAL_GUEST_EMAILS`.

The Better Auth `mounts` / `resolveSession` / `linkedSessionActive` wiring in `server/core/app.ts`
was **kept** (the `c90f882` diff would have removed it; that part was not applied).

## Migrations
`drizzle/0000`–`0016` are present and applied automatically per schema. Verified on a clean database:

- `0015_better_auth.sql` — `user`, `session`, `account`, `verification`, `organization`, `member`, `invitation`.
- `0016_better_auth_hardening.sql` — `sessions.ba_session_id` column + `sessions_ba_session_id_idx`.

## Runtime evidence
| | |
|---|---|
| Database | `gohl_integration_v1` (isolated, schema `public`, 699 tables) |
| Port / URL | `4750` — http://127.0.0.1:4750 |
| Runtime | PostgreSQL only; SQLite fallback disabled at startup |

Verified: guest personas (`?pghl_as=admin`/`developer`), legacy login, Better Auth native
`POST /api/auth/sign-in/email` (200), CRM contact/company create→read→update→delete, persistence
after process restart, multi-tenant data isolation (location A ≠ B), member role denied other
locations (403) and admin routes (403), GTM/Treg routes present and correctly report
`config_required` with provider execution disabled (no paid calls).

## Tests
| Suite | Result |
|---|---|
| `better-auth.test.ts` | 7/7 |
| `auth.test.ts` | 27/27 |
| `auth-unit.test.ts` | 19/19 |
| `security.test.ts` | 34/34 |
| `record-access.test.ts` | 21/21 |
| `api.test.ts` | 23/23 |
| `api-contract.test.ts` | 9/9 |
| `fusion-gtm.test.ts` | 9/9 |
| `treg-connector.test.ts` | 3/3 |
| `localisation-regression-routes.test.ts` | 64/64 |
| Server + web TypeScript | pass |
| `npm run build` | pass |

Localisation gate (`artemis-fusion-gtm`): **117/117 OWNER APPROVED, 0 regressions**.

## Fixes in this revision
- `web/src/i18n/en/forms.ts` — removed duplicate object keys (TS1117).
- `web/src/pages/Funnels.tsx` — removed unused `setFocusBlock` (TS6133).
- `tests/better-auth.test.ts` — updated for the hardened sign-up semantics (signup policy enforced,
  `autoSignIn:false`, no session before e-mail verification).
- `tests/api-contract.test.ts` — taught the contract test about the Better Auth mount routes.

## Preserved
Original GoHyperLevel modules, the 117 owner-approved English routes and canonical URLs, AGPL-3.0-only
licensing and upstream attribution. No SQLite runtime fallback. Better Auth owns password identity;
GoHyperLevel still owns locations, roles, permissions, audit and the remaining legacy auth methods.

## Stopped for review
No parent submodule pin update, no shared-core release/tag, no `main` merge, no deployment, no paid
provider calls.
