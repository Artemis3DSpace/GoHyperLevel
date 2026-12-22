# Shared-core agent instructions

GoHyperLevel-English is the common application foundation and standalone GoHyperLevel product. Develop shared database, authentication, security, CRM and business functionality here once. Keep Artemis Fusion Treg integration, prospecting, enrichment and autonomous sales agents, and future Dynaxis-specific features in their respective product-owned extension layers or product repositories. The approved baseline already contains product-specific code; preserve it until its extraction has been designed and verified, and do not add more product-specific behaviour to core.

Preserve all 117 approved English routes and canonical URLs, the English localisation checkpoint tags, existing user data, and AGPL-3.0-only licensing, LICENSE, NOTICE and upstream attribution. Do not resume German translation batches or redesign approved pages.

Develop on feature branches and integrate through review; do not merge to main without owner approval, force-push, or move recovery tags. Publish versioned tested core revisions and let each downstream product adopt an explicit pinned commit after its own regression and integration checks. Never automatically upgrade a product's pin.

Each product must use separate databases, credentials, environments and tenant boundaries. Do not reset or reseed user databases; use consistent backups and restore to a new location. Guest access is local-only and must never be enabled in production. No local Docker, Neon, Supabase or Convex in this phase; paid infrastructure requires owner budget approval. Do not implement PostgreSQL migration until the owner approves its plan. Do not expose secrets or databases in commits.

## Permanent guardrails (owner-approved)

### Original functionality and design
- Preserve original GoHyperLevel functionality, native pages, components, sidebar, navigation, icons, fonts, typography and themes; never rewrite, simplify or replace native pages. New features reuse native architecture and design components. Reuse existing implementations before introducing alternatives. Obtain owner approval before changing an existing visual design.

### Source of truth
- Evidence order: original GoHyperLevel **v1.0.77** source, the original demo specification (`tests/demo.test.ts` @ v1.0.77, `docs/demo-mode.md`), existing owner-approved English work, then this consolidated implementation. Distinguish later upstream releases from regressions; never automatically replace the current application with upstream HEAD.

### Demonstration content and localisation
- Preserve every original demonstration, business scenario, template, tutorial and example. Translate descriptive content into professional British English while preserving original fictional identities, proper nouns, addresses, quantities, financial values, scenarios, relationships and record identifiers, and never rewrite demonstration content with invented alternatives. Legitimate diacritics in proper nouns are not translation failures.
- Never rename canonical data values, internal identifiers, database contracts, API parameters or template variables as part of translation. Never use word-by-word substitution or uncontrolled repository-wide search-and-replace; preserve placeholders, formatting, variables, HTML structure and functional behaviour.
- Never run `scripts/fusion-offline-fill-overlay.py` (quarantined).

### Architecture and integration
- Preserve PostgreSQL 16 + Drizzle, Better Auth, tenant isolation and permissions, original CRM, GTM, Treg data integrations, enterprise billing/usage metering/cost controls, BYOK AI providers and original workflows/automations/MCP. Do not duplicate services or functionality.

### Testing and acceptance
- Never weaken, remove or redefine acceptance tests; never report skipped, blocked or unverified functionality as passed. HTTP 200, a rendered heading, a successful build or an automated language scan alone does not establish functional or visual parity. Report route rendering, visual parity, interactive functionality, demo-content parity, localisation and owner acceptance as separate categories. Historical OWNER APPROVED is not approval of later changes. Independent review is required before integrating substantive changes.

### Scope, files and databases
- Default to read-only inspection unless implementation is explicitly authorised; each assignment requires an explicit permitted file list. Do not make opportunistic fixes outside an authorised assignment; keep discovered defects in the existing audit ledger. No destructive changes, resets, reseeding or force-pushing; no authoritative schema or data changes without approval. Demonstration repairs must be isolated, minimal and preserve existing record IDs and relationships.

### Resources and permissions
- Maintain ≥5 GiB free disk; no new worktrees, clones, duplicate databases, dependency reinstalls or redundant builds; no Docker/Colima; no duplicate media downloads; no paid provider calls. Reuse existing evidence and compiled assets; do not repeat completed checks. Never modify or bypass supervision settings, instruction files, approval boundaries or protective tests without explicit owner authorisation. No automatic commits, pushes, merges or deployments.

### Environment
- Authoritative implementation checkout: `.local/integration-4e39f7f`. Primary app `http://localhost:4750` on PostgreSQL 16 schema `gohl_integration_v1.public`; isolated demo `http://localhost:4751` on schema `artemis_parity_demo`. Checkpoint SHAs are preservation references, not instructions to reset or detach HEAD.
