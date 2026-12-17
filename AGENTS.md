# Shared-core agent instructions

GoHyperLevel-English is the common application foundation and standalone GoHyperLevel product. Develop shared database, authentication, security, CRM and business functionality here once. Keep Artemis Fusion Treg integration, prospecting, enrichment and autonomous sales agents, and future Dynaxis-specific features in their respective product-owned extension layers or product repositories. The approved baseline already contains product-specific code; preserve it until its extraction has been designed and verified, and do not add more product-specific behaviour to core.

Preserve all 117 approved English routes and canonical URLs, the English localisation checkpoint tags, existing user data, and AGPL-3.0-only licensing, LICENSE, NOTICE and upstream attribution. Do not resume German translation batches or redesign approved pages.

Develop on feature branches and integrate through review; do not merge to main without owner approval, force-push, or move recovery tags. Publish versioned tested core revisions and let each downstream product adopt an explicit pinned commit after its own regression and integration checks. Never automatically upgrade a product's pin.

Each product must use separate databases, credentials, environments and tenant boundaries. Do not reset or reseed user databases; use consistent backups and restore to a new location. Guest access is local-only and must never be enabled in production. No local Docker, Neon, Supabase or Convex in this phase; paid infrastructure requires owner budget approval. Do not implement PostgreSQL migration until the owner approves its plan. Do not expose secrets or databases in commits.
