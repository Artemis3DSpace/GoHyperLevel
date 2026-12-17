-- Module triggers that are declared in module migration SQLite DDL but must also exist in PostgreSQL.
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."cognee_location_deleted_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "migration_full_01"."cognee_deletions" (id, location_id, type, dataset_id, data_id, reason, after_cognify, attempts, next_attempt_at, last_error, created_at)
  SELECT substr(md5(random()::text || clock_timestamp()::text), 1, 20), location_id, type, dataset_id, '', 'location_deleted', 0, 0, NULL, '', to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  FROM "migration_full_01"."cognee_state" WHERE location_id = OLD.id AND dataset_id <> '';
  RETURN OLD;
END $$;
--> statement-breakpoint
CREATE TRIGGER "cognee_location_deleted" BEFORE DELETE ON "migration_full_01"."locations" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."cognee_location_deleted_fn"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."oauth_appt_touch_upd_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "migration_full_01"."oauth_appt_touch" (appointment_id, changed_at)
  VALUES (NEW.id, to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
  ON CONFLICT (appointment_id) DO UPDATE SET changed_at = excluded.changed_at;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER "oauth_appt_touch_upd" AFTER UPDATE OF start_at, end_at, status, title, notes ON "migration_full_01"."appointments" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."oauth_appt_touch_upd_fn"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."message_outbound_queue_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "migration_full_01"."message_outbound_queue" (message_id, location_id, queued_at)
  VALUES (NEW.id, NEW.location_id, to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
  ON CONFLICT (message_id) DO NOTHING;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER "message_outbound_ins" AFTER INSERT ON "migration_full_01"."messages" FOR EACH ROW WHEN (NEW.direction = 'out' AND NEW.channel <> 'call' AND NEW.status IN ('sent','delivered','read','logged')) EXECUTE FUNCTION "migration_full_01"."message_outbound_queue_fn"();
--> statement-breakpoint
CREATE TRIGGER "message_outbound_upd" AFTER UPDATE OF status ON "migration_full_01"."messages" FOR EACH ROW WHEN (NEW.direction = 'out' AND NEW.channel <> 'call' AND NEW.status IN ('sent','delivered','read','logged') AND OLD.status NOT IN ('sent','delivered','read','logged')) EXECUTE FUNCTION "migration_full_01"."message_outbound_queue_fn"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."teaminbox_in_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  fresh text := to_char(clock_timestamp() AT TIME ZONE 'UTC' - interval '2 days', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
BEGIN
  UPDATE "migration_full_01"."conversations" SET
    last_in_at = GREATEST(COALESCE(last_in_at, ''), NEW.created_at),
    awaiting_kind = CASE WHEN awaiting_since IS NULL AND NEW.created_at > fresh THEN CASE WHEN first_response_at IS NULL THEN 'first' ELSE 'next' END ELSE awaiting_kind END,
    sla_dirty = CASE WHEN awaiting_since IS NULL AND NEW.created_at > fresh THEN 1 ELSE sla_dirty END,
    awaiting_since = CASE WHEN awaiting_since IS NULL AND NEW.created_at > fresh THEN NEW.created_at ELSE awaiting_since END
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER "teaminbox_in" AFTER INSERT ON "migration_full_01"."messages" FOR EACH ROW WHEN (NEW.direction = 'in' AND NEW.channel <> 'call') EXECUTE FUNCTION "migration_full_01"."teaminbox_in_fn"();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."teaminbox_respond_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  ts text := CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') END;
BEGIN
  INSERT INTO "migration_full_01"."inbox_response_log" (id, location_id, conversation_id, contact_id, kind, inbound_at, responded_at, responder_id, assignee_id, due_at, breached, outcome)
    SELECT substr(md5(random()::text || clock_timestamp()::text), 1, 16), v.location_id, v.id, v.contact_id,
           CASE WHEN v.awaiting_kind = '' THEN 'first' ELSE v.awaiting_kind END, v.awaiting_since, ts, NEW.user_id, v.assignee_id, v.response_due_at,
           CASE WHEN v.response_due_at IS NOT NULL AND ts > v.response_due_at THEN 1 ELSE 0 END, 'replied'
    FROM "migration_full_01"."conversations" v WHERE v.id = NEW.conversation_id AND v.awaiting_since IS NOT NULL AND ts >= v.awaiting_since;
  UPDATE "migration_full_01"."conversations" SET
    awaiting_kind = CASE WHEN awaiting_since IS NOT NULL AND ts >= awaiting_since THEN '' ELSE awaiting_kind END,
    response_due_at = CASE WHEN awaiting_since IS NOT NULL AND ts >= awaiting_since THEN NULL ELSE response_due_at END,
    response_warn_at = CASE WHEN awaiting_since IS NOT NULL AND ts >= awaiting_since THEN NULL ELSE response_warn_at END,
    sla_state = CASE WHEN awaiting_since IS NOT NULL AND ts >= awaiting_since THEN '' ELSE sla_state END,
    sla_dirty = CASE WHEN awaiting_since IS NOT NULL AND ts >= awaiting_since THEN 0 ELSE sla_dirty END,
    awaiting_since = CASE WHEN awaiting_since IS NOT NULL AND ts >= awaiting_since THEN NULL ELSE awaiting_since END,
    first_response_at = COALESCE(first_response_at, ts),
    last_out_at = GREATEST(COALESCE(last_out_at, ''), ts),
    last_out_user = COALESCE(NEW.user_id, last_out_user),
    out_pending = 1
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER "teaminbox_out_ins" AFTER INSERT ON "migration_full_01"."messages" FOR EACH ROW WHEN (NEW.direction = 'out' AND NEW.channel <> 'call' AND NEW.status IN ('sent','logged','delivered','read') AND (NEW.user_id IS NOT NULL OR NEW.source = 'manual')) EXECUTE FUNCTION "migration_full_01"."teaminbox_respond_fn"();
--> statement-breakpoint
CREATE TRIGGER "teaminbox_out_upd" AFTER UPDATE OF status ON "migration_full_01"."messages" FOR EACH ROW WHEN (NEW.direction = 'out' AND NEW.channel <> 'call' AND NEW.status IN ('sent','logged','delivered','read') AND (NEW.user_id IS NOT NULL OR NEW.source = 'manual') AND OLD.status NOT IN ('sent','logged','delivered','read')) EXECUTE FUNCTION "migration_full_01"."teaminbox_respond_fn"();
