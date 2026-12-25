-- Restore task planning indexes without the spurious NULLS FIRST clauses so ASC ORDER BY can use them.
DROP INDEX IF EXISTS "migration_full_01"."ix_tasks_open_due";
--> statement-breakpoint
CREATE INDEX "ix_tasks_open_due" ON "migration_full_01"."tasks"("done", COALESCE("due_at", '9999'), "created_at");
--> statement-breakpoint
DROP INDEX IF EXISTS "migration_full_01"."ix_tasks_loc_open";
--> statement-breakpoint
CREATE INDEX "ix_tasks_loc_open" ON "migration_full_01"."tasks"("location_id", "done", COALESCE("due_at", '9999'), "created_at");
