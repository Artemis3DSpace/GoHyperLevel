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
  ELSIF vtype = 'boolean' THEN
    RETURN CASE WHEN val::text = 'true' THEN '1' ELSE '0' END;
  ELSIF vtype IN ('object', 'array') THEN
    RETURN val::text;
  ELSE
    RETURN val #>> '{}';
  END IF;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json_each(input text, path text)
RETURNS TABLE("key" text, "value" text, "type" text)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  j jsonb;
  parts text[];
  sub jsonb;
BEGIN
  IF input IS NULL OR path IS NULL OR btrim(input) = '' THEN
    RETURN;
  END IF;
  BEGIN
    j := input::jsonb;
  EXCEPTION WHEN OTHERS THEN
    RETURN;
  END;
  IF path = '$' THEN
    sub := j;
  ELSE
    parts := "migration_full_01".pghl_json_path_parts(path);
    IF array_length(parts, 1) IS NULL THEN
      RETURN;
    END IF;
    sub := j #> parts;
  END IF;
  IF sub IS NULL OR jsonb_typeof(sub) NOT IN ('array', 'object') THEN
    RETURN;
  END IF;
  RETURN QUERY SELECT r."key", r."value", r."type" FROM "migration_full_01".pghl_json_each(sub::text) AS r;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "migration_full_01".pghl_json_num(input text)
RETURNS double precision
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  t text;
BEGIN
  IF input IS NULL THEN
    RETURN NULL;
  END IF;
  t := lower(btrim(input));
  IF t = '' OR t = 'null' THEN
    RETURN NULL;
  ELSIF t = 'true' THEN
    RETURN 1;
  ELSIF t = 'false' THEN
    RETURN 0;
  END IF;
  RETURN t::double precision;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

