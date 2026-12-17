-- Align expression indexes with the ORDER BY clauses used by the application in PostgreSQL.
DROP INDEX IF EXISTS "migration_full_01"."ix_contacts_recent";
--> statement-breakpoint
CREATE INDEX "ix_contacts_recent" ON "migration_full_01"."contacts"(COALESCE("last_activity_at", "created_at") DESC NULLS FIRST);
