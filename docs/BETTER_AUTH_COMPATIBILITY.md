# Better Auth compatibility and security model

This document records which authentication components are part of the Better Auth 1.6.27 runtime,
which legacy GoHyperLevel pieces remain as **temporary compatibility mechanisms**, and which legacy
capabilities are **required** because Better Auth does not replace them.

The GoHyperLevel database remains the **single source of truth** for users, roles, sub-accounts
(locations), permissions and audit data. Better Auth adds modern identity/session primitives on top
of that model; its organization plugin is a read-only projection of GoHyperLevel tenancy.

## Runtime pieces

| Component | Role | Status |
| --- | --- | --- |
| Better Auth 1.6.27 (`server/modules/better-auth.ts`) | Native sign-up / sign-in / email verification / password reset / session lookup / password hashing | Active |
| Drizzle PG schema (`server/core/better-auth-schema.ts`, `drizzle/0015_better_auth.sql`) | `user`, `session`, `account`, `verification`, `organization`, `member`, `invitation` | Active |
| `drizzle/0016_better_auth_hardening.sql` | Adds `sessions.ba_session_id` (+ index) to link GoHyperLevel mirror sessions to Better Auth sessions | Active |
| `server/services/auth-guard.ts` | Shared login throttles, IP/account lockout, password length policy | Active |
| `pghl_ba.session_token` (or `__Secure-pghl_ba.session_token` on HTTPS) | Signed Better Auth session cookie; `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, `Path=/` | Active |
| Legacy `sessions` table | Device list source of truth for legacy-only logins (passkey/SSO/magic/cloud/invite), mirror of password logins, and compatibility layer for modules that still read it | Temporary compatibility |
| Legacy `/api/auth/login`, `/api/auth/logout`, `/api/auth/setup`, `/api/me/password`, admin password patch, `/api/me/sessions*` | GoHyperLevel account/device/policy entry points; password routes bridge both stores | Temporary compatibility (kept for existing UI/API and modules) |
| Legacy scrypt hash format | Existing migrated credentials; Better Auth uses the same hash/verify functions | Required for existing accounts / compatibility |

## Authentication rules

### Password login and sign-up

* GoHyperLevel `/api/auth/login` remains the policy-enforcing login route: login policy (password
  off / SSO enforced), IP + account lockout, second factor (TOTP / admin passkey duty), unverified
  Better Auth identity refusal, then Better Auth `signInEmail` creates the Better Auth session and
  `startSession` creates a linked legacy mirror row (`sessions.ba_session_id`).
* Native `POST /api/auth/sign-in/email` wraps the same policy, lockout and rate-limit state:
  * IP/account failures are shared with `/api/auth/login` through `auth-guard.ts`.
  * Login policy and SSO-enforced domains are checked with `passwordRefused`.
  * TOTP users and admins subject to the 2FA policy who have a passkey are refused with `403` and
    directed to `/api/auth/login` (only GoHyperLevel can verify the second factor). An admin who has
    not set up 2FA yet may sign in and is then restricted by the existing GoHyperLevel 2FA gate.
  * Unverified accounts are refused (`403`).
  * A Better Auth identity that does not match the legacy user id/email is refused.
* Native `POST /api/auth/sign-up/email` applies the same password policy and login-policy signup
  rules / invitations, requires verified e-mail (`requireEmailVerification`, `autoSignIn: false`)
  and returns a synthetic/ no-session response. New customers receive no locations/permissions
  beyond an explicitly accepted invitation; they cannot obtain an authenticated app session until
  the verification link is opened. Migrated legacy accounts are mirrored as `email_verified = true`
  and keep access.
* Passwords remain at least 8 and at most 1024 characters (`checkPasswordPolicy` / Better Auth
  bounds). New password writes are scrypt-hashed with the shared helpers.

### Identity matching and fallback matrix

A Better Auth session is only valid when the Better Auth user id **and** e-mail (case-insensitive)
match a live GoHyperLevel `users` row. Deleted/reassigned identities are treated as invalid.

| Request cookies | Result |
| --- | --- |
| Valid Better Auth cookie, matching verified identity | Authenticated as the matching GoHyperLevel user |
| Present Better Auth cookie that is invalid, expired, revoked, or identity-mismatched | `401`, **no fallback** to any legacy cookie |
| Present Better Auth cookie for an unverified account | `403`, **no fallback** |
| No Better Auth cookie, legacy `pghl_session` row | Legacy session allowed, except a row linked to a Better Auth session (`ba_session_id`) is only usable while that Better Auth session still exists and has not expired; otherwise the mirror row is deleted and the request is `401` |
| Legacy-only cookie for modules that still read `sessions` (SSE/stream/connectors) | Works only for logins created through legacy flows; password logins always mirror a row, and signing out through either cookie removes the linked pair |

Legacy sessions created by passkey / SSO / magic-link / invite / cloud flows have no Better Auth
session; they remain valid legacy sessions and appear in device management with their legacy
`sha256(token)` handle IDs.

### Session management, logout, revocation and password changes

* `GET /api/me/sessions` merges live Better Auth `"session"` rows (`ba-<session id>` IDs) with
  unlinked legacy rows (legacy handle IDs). Linked legacy mirror rows are hidden because the
  corresponding Better Auth row represents them. Exactly one row is marked `current`.
* `DELETE /api/me/sessions/:id` revokes the target Better Auth session plus its linked legacy
  mirror rows, or the target legacy row plus its linked Better Auth session. Only the current
  browser's cookies are cleared when the revoked session was current; other sessions stay intact.
* `POST /api/me/sessions/revoke-others` keeps the current Better Auth/legacy pair and deletes all
  other sessions in both stores.
* `POST /api/users/:id/sessions/revoke` (admin) deletes all sessions of the user in both stores.
* `/api/auth/logout` and native `POST /api/auth/sign-out` revoke the presented Better Auth session,
  its linked legacy mirror rows, and any presented legacy session (including a legacy-only cookie
  linked to a Better Auth session), then clear both cookies.
* `/api/me/password` (self), admin `PATCH /api/users/:id` password, native reset submission, invite
  acceptance, and `/api/me/password/set` (first password for SSO accounts) sync the new hash into
  both stores and revoke other sessions in both stores (self change keeps the current login;
  admin/other resets and resets revoke everything).
* Session lifetime follows the GoHyperLevel login policy (`sessionDays`) in both stores; Better
  Auth cookie `Max-Age` is aligned to the stored session expiry. `session` rows and legacy rows
  are pruned after expiry. Better Auth session cookie cache is disabled so revocation/expiry is
  always checked in the database.

### Native Better Auth endpoint allowlist

Only the following native endpoints are reachable (others return `403`/`404`):

| Endpoint | Controls |
| --- | --- |
| `POST /api/auth/sign-in/email` | Origin check, global/IP/account throttles, lockout, policy/SSO, MFA/admin-2FA refusal, unverified refusal, identity match |
| `POST /api/auth/sign-up/email` | Origin check, IP throttle, password policy, signup policy/invites, no auto sign-in, verification email; no app access before verification |
| `GET`/`POST /api/auth/get-session` | Requires valid verified identity, no fallback |
| `POST /api/auth/sign-out` | Origin check; revokes both stores |
| `POST /api/auth/request-password-reset` | Origin check, IP/email throttles, policy/SSO check, safe `redirectTo` validation, no token/link logging |
| `POST /api/auth/reset-password` | Origin check, IP throttle, password policy, token/account/policy checks, revokes both stores and syncs legacy hash |
| `GET /api/auth/reset-password/:token` | Safe callback URL validation only; redirects to the trusted/local reset page |
| `GET /api/auth/verify-email` | IP throttle, safe callback validation, syncs organization projection after success |
| `GET /api/auth/organization/list` | Read-only; requires valid verified session |

All native organization mutations, account/password/email mutation endpoints, session-list/revoke
endpoints, social/account-linking endpoints and token endpoints are blocked. Those operations are
handled by the GoHyperLevel routes above.

## Organization / membership sync

* Authoritative tenancy: `users.role`, `users.locations`, `locations`. `users.role = 'admin'` maps
  to membership in every location; members map to their listed known locations. Permissions are
  never derived from Better Auth.
* `syncOrganizations()` runs in a single transaction with
  `pg_advisory_xact_lock(hashtext('pghl:better-auth:org-sync'))`, diffs desired memberships and
  upserts/deletes only changed rows (organizations mirror locations 1:1).
* Triggered at module start, after relevant authenticated mutations (users, locations, cloud/team,
  agency clients, academy sandbox, feedback support setup) and explicitly after public provisioning,
  invite-signup, email verification, SSO role sync, deletes and cloud tenant erasure. Read endpoints
  do not trigger sync.
* Native organization mutations are blocked, so Better Auth can never grant itself location access.

## Logging and secrets

* Auth e-mails are sent through `app.services.authMailer` or the configured mailer; when delivery
  is skipped or logged, only a generic warning is written — reset/verification links, tokens and
  credentials are never logged.
* The Better Auth logger only emits sanitized error messages (URLs/token-like strings redacted).
* Secrets, database files and credentials remain out of logs and commits.

## Legacy components that remain required

These are not replaced by Better Auth and stay as legacy modules/services:

* Passkeys / WebAuthn (registration, sign-in, second factor, admin reset).
* SSO: OIDC, Google/Microsoft/Apple, social login, group-to-role mappings, SSO enforcement and
  domain discovery, account linking.
* Magic-link and invitation flows (SaaS/cloud/agency invites, first-password flows).
* Two-factor authentication (TOTP + backup codes), admin 2FA duty/gate and break-glass policy.
* Login policy (method switches per location/client, session days, signup modes, invite lists).
* API keys, bearer tokens, local guest access, audit log and device metadata.
* Mail delivery (`messaging.ts`, `authMailer`), cloud/SaaS provisioning, tenant/billing flows.
* Modules that still authenticate directly against the legacy `sessions` table (SSE streams,
  connectors, mobile/board/presence helpers). The legacy session mirror and linked-session rules
  above exist to keep these working until they are migrated to the central auth resolver.

## Migrations and rollout notes

* `drizzle/0016_better_auth_hardening.sql` only adds a nullable `sessions.ba_session_id` column and
  index; existing data and sessions are preserved.
* Production and tests use isolated PostgreSQL schemas; do not modify the validated running app
  schema during rollout. Apply migrations to the new schema before starting the hardened server.
