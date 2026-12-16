-- SQLGlot-converted record cleanup triggers.
CREATE FUNCTION "migration_full_01"."cleanup_assoc_cascade_companies_company"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE ("a_type" = 'company' AND "a_id" = OLD."id") OR ("b_type" = 'company' AND "b_id" = OLD."id"); RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "assoc_cascade_companies_company" AFTER DELETE ON "migration_full_01"."companies" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_assoc_cascade_companies_company"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_assoc_cascade_contacts_contact"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE ("a_type" = 'contact' AND "a_id" = OLD."id") OR ("b_type" = 'contact' AND "b_id" = OLD."id"); RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "assoc_cascade_contacts_contact" AFTER DELETE ON "migration_full_01"."contacts" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_assoc_cascade_contacts_contact"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_assoc_cascade_opportunities_opportunity"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE ("a_type" = 'opportunity' AND "a_id" = OLD."id") OR ("b_type" = 'opportunity' AND "b_id" = OLD."id"); RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "assoc_cascade_opportunities_opportunity" AFTER DELETE ON "migration_full_01"."opportunities" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_assoc_cascade_opportunities_opportunity"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_assoc_cascade_pm_projects_pm_project"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE ("a_type" = 'pm_project' AND "a_id" = OLD."id") OR ("b_type" = 'pm_project' AND "b_id" = OLD."id"); RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "assoc_cascade_pm_projects_pm_project" AFTER DELETE ON "migration_full_01"."pm_projects" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_assoc_cascade_pm_projects_pm_project"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_assoc_cascade_tasks_task"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE ("a_type" = 'task' AND "a_id" = OLD."id") OR ("b_type" = 'task' AND "b_id" = OLD."id"); RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "assoc_cascade_tasks_task" AFTER DELETE ON "migration_full_01"."tasks" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_assoc_cascade_tasks_task"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_assoc_cascade_tickets_ticket"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE ("a_type" = 'ticket' AND "a_id" = OLD."id") OR ("b_type" = 'ticket' AND "b_id" = OLD."id"); RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "assoc_cascade_tickets_ticket" AFTER DELETE ON "migration_full_01"."tickets" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_assoc_cascade_tickets_ticket"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_oauth_appt_touch_del"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."oauth_appt_touch" WHERE "appointment_id" = OLD."id"; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "oauth_appt_touch_del" AFTER DELETE ON "migration_full_01"."appointments" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_oauth_appt_touch_del"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_object_records_deleted"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."associations" WHERE "a_id" = OLD."id" OR "b_id" = OLD."id"; DELETE FROM "migration_full_01"."record_notes" WHERE "record_id" = OLD."id"; DELETE FROM "migration_full_01"."record_activities" WHERE "record_id" = OLD."id"; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "object_records_deleted" AFTER DELETE ON "migration_full_01"."object_records" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_object_records_deleted"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."cleanup_record_props_opportunity_deleted"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM "migration_full_01"."record_props" WHERE "object_key" = 'opportunity' AND "record_id" = OLD."id"; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "record_props_opportunity_deleted" AFTER DELETE ON "migration_full_01"."opportunities" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cleanup_record_props_opportunity_deleted"();
