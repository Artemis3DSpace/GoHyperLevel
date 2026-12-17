-- PostgreSQL full-text message search index (replaces SQLite FTS5 messages_fts).
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "migration_full_01"."messages_fts" (
  mid text PRIMARY KEY,
  subject text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  norm text NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "migration_full_01"."messages_fts_state" (
  id integer PRIMARY KEY CHECK (id = 1),
  cursor_created_at text NOT NULL DEFAULT '',
  cursor_id text NOT NULL DEFAULT '',
  done integer NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."pghl_fold_text"(input text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT translate(lower(COALESCE(input, '')), 'äöüßáàâãåéèêëíìîïóòôõøúùûñçýÿ', 'aousaaaaaeeeeiiiiooooouuuncyy')
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."pghl_message_search_norm"(subject text, body text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT ' ' || trim(regexp_replace(
    "migration_full_01"."pghl_fold_text"(regexp_replace(COALESCE(subject, '') || ' ' || COALESCE(body, ''), '<[^>]*>', ' ', 'g')),
    '[^a-z0-9@._-]+', ' ', 'g')) || ' '
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."messages_fts_ai_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "migration_full_01"."messages_fts"(mid, subject, body, norm)
  VALUES (NEW.id, COALESCE(NEW.subject, ''), COALESCE(NEW.body, ''), "migration_full_01"."pghl_message_search_norm"(NEW.subject, NEW.body))
  ON CONFLICT (mid) DO UPDATE SET subject = EXCLUDED.subject, body = EXCLUDED.body, norm = EXCLUDED.norm;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01"."messages_fts_ad_fn"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM "migration_full_01"."messages_fts" WHERE mid = OLD.id;
  RETURN OLD;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "messages_fts_ai" ON "migration_full_01"."messages";
--> statement-breakpoint
CREATE TRIGGER "messages_fts_ai" AFTER INSERT ON "migration_full_01"."messages" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."messages_fts_ai_fn"();
--> statement-breakpoint
DROP TRIGGER IF EXISTS "messages_fts_ad" ON "migration_full_01"."messages";
--> statement-breakpoint
CREATE TRIGGER "messages_fts_ad" AFTER DELETE ON "migration_full_01"."messages" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."messages_fts_ad_fn"();
--> statement-breakpoint
DROP TRIGGER IF EXISTS "messages_fts_au" ON "migration_full_01"."messages";
--> statement-breakpoint
CREATE TRIGGER "messages_fts_au" AFTER UPDATE OF subject, body ON "migration_full_01"."messages" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."messages_fts_ai_fn"();
