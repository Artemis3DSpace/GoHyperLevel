-- Project planner triggers kept in sync with plain task rows (SQLite trigger DDL from services/pm-schema.ts).
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."pm_tasks_after_insert_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "migration_full_01"."tasks" SET project_id = (SELECT id FROM "migration_full_01"."pm_projects" WHERE location_id = NEW.location_id AND is_default = 1)
    WHERE id = NEW.id AND project_id IS NULL;
  UPDATE "migration_full_01"."tasks" SET status_id = (SELECT id FROM "migration_full_01"."pm_statuses" WHERE project_id = "migration_full_01"."tasks".project_id AND category = CASE WHEN "migration_full_01"."tasks".done = 1 THEN 'done' ELSE 'todo' END ORDER BY position LIMIT 1)
    WHERE id = NEW.id AND status_id IS NULL AND project_id IS NOT NULL;
  INSERT INTO "migration_full_01"."pm_assignees" (task_id, user_id, created_at)
    SELECT NEW.id, NEW.assigned_to, NEW.created_at WHERE NEW.assigned_to IS NOT NULL
    ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "pm_tasks_after_insert" ON "migration_full_01"."tasks";
--> statement-breakpoint
CREATE TRIGGER "pm_tasks_after_insert" AFTER INSERT ON "migration_full_01"."tasks" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."pm_tasks_after_insert_fn"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."pm_tasks_done_changed_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  cur integer;
BEGIN
  SELECT CASE WHEN category = 'done' THEN 1 ELSE 0 END INTO cur FROM "migration_full_01"."pm_statuses" WHERE id = NEW.status_id;
  IF COALESCE(cur, -1) = NEW.done THEN RETURN NEW; END IF;
  UPDATE "migration_full_01"."tasks" SET status_id = (SELECT id FROM "migration_full_01"."pm_statuses" WHERE project_id = NEW.project_id AND category = CASE WHEN NEW.done = 1 THEN 'done' ELSE 'todo' END ORDER BY position LIMIT 1)
    WHERE id = NEW.id AND project_id IS NOT NULL;
  RETURN NEW;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "pm_tasks_done_changed" ON "migration_full_01"."tasks";
--> statement-breakpoint
CREATE TRIGGER "pm_tasks_done_changed" AFTER UPDATE OF done ON "migration_full_01"."tasks" FOR EACH ROW WHEN (NEW.done IS DISTINCT FROM OLD.done) EXECUTE FUNCTION "migration_full_01"."pm_tasks_done_changed_fn"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."pm_tasks_assignee_changed_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM "migration_full_01"."pm_assignees" WHERE task_id = NEW.id AND user_id = OLD.assigned_to;
  IF NEW.assigned_to IS NOT NULL THEN
    INSERT INTO "migration_full_01"."pm_assignees" (task_id, user_id, created_at)
      VALUES (NEW.id, NEW.assigned_to, to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
      ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "pm_tasks_assignee_changed" ON "migration_full_01"."tasks";
--> statement-breakpoint
CREATE TRIGGER "pm_tasks_assignee_changed" AFTER UPDATE OF assigned_to ON "migration_full_01"."tasks" FOR EACH ROW WHEN (NEW.assigned_to IS DISTINCT FROM OLD.assigned_to) EXECUTE FUNCTION "migration_full_01"."pm_tasks_assignee_changed_fn"();
