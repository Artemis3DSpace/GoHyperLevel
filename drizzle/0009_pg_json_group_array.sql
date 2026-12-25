-- SQLite's json_group_array() aggregate has no PostgreSQL equivalent. Application queries use it to
-- rebuild JSON text columns (tags, collection ids, duplicate-id lists), so the compat function must
-- return JSON *text* just like SQLite rather than a json/jsonb value.
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json_group_array_sfunc(state jsonb, val anyelement)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(state, '[]'::jsonb) || jsonb_build_array(to_jsonb(val));
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json_group_array_final(state jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(state, '[]'::jsonb)::text;
$$;
--> statement-breakpoint
DROP AGGREGATE IF EXISTS "migration_full_01".json_group_array(anyelement);
--> statement-breakpoint
CREATE AGGREGATE "migration_full_01".json_group_array(anyelement) (
  SFUNC = "migration_full_01".pghl_json_group_array_sfunc,
  STYPE = jsonb,
  FINALFUNC = "migration_full_01".pghl_json_group_array_final,
  INITCOND = '[]'
);
