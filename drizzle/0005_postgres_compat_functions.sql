-- PostgreSQL compatibility functions and views for SQLite-origin SQL queries.
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json_path_parts(path text)
RETURNS text[]
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  rest text;
  parts text[] := ARRAY[]::text[];
  i int := 1;
  len int;
  ch text;
  buf text := '';
  in_bracket boolean := false;
BEGIN
  IF path IS NULL OR path = '' OR path = '$' THEN
    RETURN parts;
  END IF;
  rest := CASE WHEN left(path, 1) = '$' THEN substr(path, 2) ELSE path END;
  len := char_length(rest);
  WHILE i <= len LOOP
    ch := substr(rest, i, 1);
    IF NOT in_bracket THEN
      IF ch = '.' THEN
        IF buf <> '' THEN
          parts := array_append(parts, buf);
          buf := '';
        END IF;
      ELSIF ch = '[' THEN
        IF buf <> '' THEN
          parts := array_append(parts, buf);
          buf := '';
        END IF;
        in_bracket := true;
      ELSE
        buf := buf || ch;
      END IF;
    ELSE
      IF ch = ']' THEN
        parts := array_append(parts, buf);
        buf := '';
        in_bracket := false;
      ELSE
        buf := buf || ch;
      END IF;
    END IF;
    i := i + 1;
  END LOOP;
  IF buf <> '' THEN
    parts := array_append(parts, buf);
  END IF;
  RETURN parts;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json_each(input text)
RETURNS TABLE("key" text, "value" text, "type" text)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  j jsonb;
  jtype text;
  elem jsonb;
  idx bigint := 0;
  rec record;
BEGIN
  IF input IS NULL OR btrim(input) = '' THEN
    RETURN;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN;
  END;
  jtype := jsonb_typeof(j);
  IF jtype = 'array' THEN
    FOR elem IN SELECT jsonb_array_elements(j) LOOP
      key := idx::text;
      type := jsonb_typeof(elem);
      value := CASE
        WHEN type IN ('object', 'array') THEN elem::text
        WHEN type = 'null' THEN NULL
        ELSE elem #>> '{}'
      END;
      RETURN NEXT;
      idx := idx + 1;
    END LOOP;
  ELSIF jtype = 'object' THEN
    FOR rec IN SELECT k, v FROM jsonb_each(j) AS t(k, v) LOOP
      key := rec.k;
      type := jsonb_typeof(rec.v);
      value := CASE
        WHEN type IN ('object', 'array') THEN rec.v::text
        WHEN type = 'null' THEN NULL
        ELSE rec.v #>> '{}'
      END;
      RETURN NEXT;
    END LOOP;
  END IF;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_extract(input text, path text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
  val jsonb;
  vtype text;
BEGIN
  IF input IS NULL OR path IS NULL OR btrim(input) = '' THEN
    RETURN NULL;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;
  IF path = '$' THEN
    val := j;
  ELSE
    parts := "migration_full_01".pghl_json_path_parts(path);
    IF array_length(parts, 1) IS NULL THEN
      RETURN NULL;
    END IF;
    val := j #> parts;
  END IF;
  IF val IS NULL THEN
    RETURN NULL;
  END IF;
  vtype := jsonb_typeof(val);
  IF vtype = 'null' THEN
    RETURN NULL;
  ELSIF vtype IN ('object', 'array') THEN
    RETURN val::text;
  ELSE
    RETURN val #>> '{}';
  END IF;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_type(input text, path text DEFAULT '$')
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
  val jsonb;
  vtype text;
BEGIN
  IF input IS NULL OR path IS NULL OR btrim(input) = '' THEN
    RETURN NULL;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;
  IF path = '$' THEN
    val := j;
  ELSE
    parts := "migration_full_01".pghl_json_path_parts(path);
    val := j #> parts;
  END IF;
  IF val IS NULL THEN
    RETURN NULL;
  END IF;
  vtype := jsonb_typeof(val);
  IF vtype = 'boolean' THEN
    RETURN CASE WHEN val::text = 'true' THEN 'true' ELSE 'false' END;
  ELSIF vtype = 'number' THEN
    RETURN CASE WHEN val::text ~ '^-?[0-9]+$' THEN 'integer' ELSE 'real' END;
  ELSIF vtype = 'string' THEN
    RETURN 'text';
  END IF;
  RETURN vtype;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_valid(input text)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF input IS NULL OR btrim(input) = '' THEN
    RETURN 0;
  END IF;
  PERFORM input::jsonb;
  RETURN 1;
EXCEPTION WHEN OTHERS THEN
  RETURN 0;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_array_length(input text, path text DEFAULT '$')
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
  val jsonb;
BEGIN
  IF input IS NULL OR btrim(input) = '' THEN
    RETURN NULL;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;
  IF path = '$' OR path IS NULL THEN
    val := j;
  ELSE
    parts := "migration_full_01".pghl_json_path_parts(path);
    val := j #> parts;
  END IF;
  IF val IS NULL OR jsonb_typeof(val) <> 'array' THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_array_length(val);
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_to_jsonb_val(val text, is_raw_json boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF val IS NULL THEN
    RETURN 'null'::jsonb;
  END IF;
  IF is_raw_json THEN
    BEGIN
      RETURN val::jsonb;
    EXCEPTION WHEN OTHERS THEN
      RETURN to_jsonb(val);
    END;
  END IF;
  RETURN to_jsonb(val);
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_insert(input text, path text, val text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
  v jsonb;
BEGIN
  IF input IS NULL THEN
    RETURN NULL;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN input;
  END;
  v := "migration_full_01".pghl_to_jsonb_val(val, false);
  IF path = '$[#]' THEN
    IF jsonb_typeof(j) = 'array' THEN
      RETURN (j || jsonb_build_array(v))::text;
    END IF;
    RETURN j::text;
  END IF;
  parts := "migration_full_01".pghl_json_path_parts(path);
  IF array_length(parts, 1) IS NULL THEN
    RETURN j::text;
  END IF;
  IF (j #> parts) IS NOT NULL THEN
    RETURN j::text;
  END IF;
  RETURN jsonb_set(j, parts, v, true)::text;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_set(input text, VARIADIC args text[])
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  i int := 1;
  n int;
  path text;
  raw_val text;
  parts text[];
  v jsonb;
BEGIN
  IF input IS NULL THEN
    RETURN NULL;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN input;
  END;
  n := coalesce(array_length(args, 1), 0);
  WHILE i + 1 <= n LOOP
    path := args[i];
    raw_val := args[i + 1];
    IF raw_val LIKE '__PGHL_JSON__:%' THEN
      v := "migration_full_01".pghl_to_jsonb_val(substr(raw_val, 15), true);
    ELSE
      v := "migration_full_01".pghl_to_jsonb_val(raw_val, false);
    END IF;
    IF path = '$[#]' AND jsonb_typeof(j) = 'array' THEN
      j := j || jsonb_build_array(v);
    ELSE
      parts := "migration_full_01".pghl_json_path_parts(path);
      IF array_length(parts, 1) IS NOT NULL THEN
        j := jsonb_set(j, parts, v, true);
      END IF;
    END IF;
    i := i + 2;
  END LOOP;
  RETURN j::text;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_set(input text, path text, val jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT "migration_full_01".json_set(input, path, CASE WHEN val IS NULL THEN NULL ELSE '__PGHL_JSON__:' || val::text END);
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_set(input text, path text, val bigint)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
BEGIN
  IF input IS NULL THEN RETURN NULL; END IF;
  j := input::jsonb;
  parts := "migration_full_01".pghl_json_path_parts(path);
  IF array_length(parts, 1) IS NULL THEN RETURN j::text; END IF;
  RETURN jsonb_set(j, parts, to_jsonb(val), true)::text;
EXCEPTION WHEN OTHERS THEN
  RETURN input;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_set(input text, path text, val double precision)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
BEGIN
  IF input IS NULL THEN RETURN NULL; END IF;
  j := input::jsonb;
  parts := "migration_full_01".pghl_json_path_parts(path);
  IF array_length(parts, 1) IS NULL THEN RETURN j::text; END IF;
  RETURN jsonb_set(j, parts, to_jsonb(val), true)::text;
EXCEPTION WHEN OTHERS THEN
  RETURN input;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".json_remove(input text, VARIADIC paths text[])
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  j jsonb;
  p text;
  parts text[];
BEGIN
  IF input IS NULL THEN
    RETURN NULL;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN input;
  END;
  FOREACH p IN ARRAY paths LOOP
    parts := "migration_full_01".pghl_json_path_parts(p);
    IF array_length(parts, 1) IS NOT NULL THEN
      j := j #- parts;
    END IF;
  END LOOP;
  RETURN j::text;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json(input text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF input IS NULL THEN RETURN 'null'::jsonb; END IF;
  RETURN input::jsonb;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".instr(str text, sub text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT strpos(str, sub);
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_parse_ts(ts text, VARIADIC mods text[] DEFAULT ARRAY[]::text[])
RETURNS timestamptz
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  t timestamptz;
  m text;
  sign_val int;
  num_val double precision;
  unit_val text;
  rx text[];
BEGIN
  IF ts IS NULL OR btrim(ts) = '' THEN
    RETURN NULL;
  END IF;
  IF lower(btrim(ts)) = 'now' THEN
    t := clock_timestamp();
  ELSIF ts ~ '^[0-9]+(\.[0-9]+)?$' THEN
    t := to_timestamp(ts::double precision);
  ELSE
    t := ts::timestamptz;
  END IF;
  IF mods IS NOT NULL THEN
    FOREACH m IN ARRAY mods LOOP
      IF m IS NULL OR btrim(m) = '' THEN CONTINUE; END IF;
      m := lower(btrim(m));
      IF m = 'start of day' THEN
        t := date_trunc('day', t AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
      ELSIF m = 'start of month' THEN
        t := date_trunc('month', t AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
      ELSIF m = 'start of year' THEN
        t := date_trunc('year', t AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
      ELSIF m IN ('utc', 'localtime') THEN
        NULL;
      ELSE
        rx := regexp_match(m, '^([+-]?\s*[0-9]+(?:\.[0-9]+)?)\s*(seconds?|minutes?|hours?|days?|months?|years?)$');
        IF rx IS NOT NULL THEN
          num_val := replace(rx[1], ' ', '')::double precision;
          unit_val := rx[2];
          t := t + (num_val::text || ' ' || unit_val)::interval;
        END IF;
      END IF;
    END LOOP;
  END IF;
  RETURN t;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".julianday(ts text, VARIADIC mods text[] DEFAULT ARRAY[]::text[])
RETURNS double precision
LANGUAGE sql
STABLE
AS $$
  SELECT (EXTRACT(EPOCH FROM "migration_full_01".pghl_parse_ts(ts, VARIADIC mods)) / 86400.0 + 2440587.5)::double precision;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".strftime(fmt text, ts text, VARIADIC mods text[] DEFAULT ARRAY[]::text[])
RETURNS text
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  t timestamptz;
  u timestamp;
  out_str text;
BEGIN
  t := "migration_full_01".pghl_parse_ts(ts, VARIADIC mods);
  IF t IS NULL OR fmt IS NULL THEN
    RETURN NULL;
  END IF;
  u := t AT TIME ZONE 'UTC';
  IF fmt = '%Y-%m-%dT%H:%M:%fZ' THEN
    RETURN to_char(u, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  ELSIF fmt = '%Y-%m-%dT%H:%M:%SZ' THEN
    RETURN to_char(u, 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  ELSIF fmt = '%Y-%m-%d' THEN
    RETURN to_char(u, 'YYYY-MM-DD');
  ELSIF fmt = '%Y-%m' THEN
    RETURN to_char(u, 'YYYY-MM');
  ELSIF fmt = '%Y' THEN
    RETURN to_char(u, 'YYYY');
  ELSIF fmt = '%H:%M' THEN
    RETURN to_char(u, 'HH24:MI');
  ELSIF fmt = '%H' THEN
    RETURN to_char(u, 'HH24');
  ELSIF fmt = '%w' THEN
    RETURN EXTRACT(DOW FROM u)::int::text;
  ELSIF fmt = '%s' THEN
    RETURN floor(EXTRACT(EPOCH FROM t))::bigint::text;
  END IF;
  out_str := fmt;
  out_str := replace(out_str, '%Y', to_char(u, 'YYYY'));
  out_str := replace(out_str, '%m', to_char(u, 'MM'));
  out_str := replace(out_str, '%d', to_char(u, 'DD'));
  out_str := replace(out_str, '%H', to_char(u, 'HH24'));
  out_str := replace(out_str, '%M', to_char(u, 'MI'));
  out_str := replace(out_str, '%S', to_char(u, 'SS'));
  out_str := replace(out_str, '%f', to_char(u, 'SS.MS'));
  out_str := replace(out_str, '%w', EXTRACT(DOW FROM u)::int::text);
  out_str := replace(out_str, '%s', floor(EXTRACT(EPOCH FROM t))::bigint::text);
  RETURN out_str;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".datetime(ts text, VARIADIC mods text[] DEFAULT ARRAY[]::text[])
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT to_char("migration_full_01".pghl_parse_ts(ts, VARIADIC mods) AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS');
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".rpt_bucket(ts text, unit text, tz text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  local_ts timestamp;
  t timestamptz;
BEGIN
  IF ts IS NULL OR btrim(ts) = '' THEN
    RETURN NULL;
  END IF;
  BEGIN
    IF ts ~ '^\d{4}-\d{2}-\d{2}$' THEN
      local_ts := ts::timestamp;
    ELSE
      t := ts::timestamptz;
      local_ts := t AT TIME ZONE COALESCE(NULLIF(tz, ''), 'UTC');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
  END;
  CASE unit
    WHEN 'day' THEN RETURN to_char(local_ts, 'YYYY-MM-DD');
    WHEN 'week' THEN RETURN to_char(date_trunc('week', local_ts), 'YYYY-MM-DD');
    WHEN 'month' THEN RETURN to_char(local_ts, 'YYYY-MM');
    WHEN 'quarter' THEN RETURN to_char(local_ts, 'YYYY') || '-Q' || EXTRACT(QUARTER FROM local_ts)::int::text;
    WHEN 'year' THEN RETURN to_char(local_ts, 'YYYY');
    WHEN 'weekday' THEN RETURN EXTRACT(ISODOW FROM local_ts)::int::text;
    WHEN 'hour' THEN RETURN to_char(local_ts, 'HH24');
    ELSE RETURN to_char(local_ts, 'YYYY-MM-DD');
  END CASE;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".rpt_tick()
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 1;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".rpt_day_start()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT to_char(date_trunc('day', clock_timestamp() AT TIME ZONE 'UTC'), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$$;
--> statement-breakpoint
CREATE OR REPLACE VIEW "migration_full_01".sqlite_master AS
SELECT
  'table'::text AS type,
  tablename::text AS name,
  tablename::text AS tbl_name,
  0::bigint AS rootpage,
  ''::text AS sql
FROM pg_tables
WHERE schemaname = current_schema();
