CREATE OR REPLACE FUNCTION "migration_full_01".pghl_sum_bool_state(state bigint, val boolean)
RETURNS bigint
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN val IS NULL THEN state
    ELSE COALESCE(state, 0) + CASE WHEN val THEN 1 ELSE 0 END
  END;
$$;
--> statement-breakpoint
DROP AGGREGATE IF EXISTS "migration_full_01".sum(boolean);
--> statement-breakpoint
CREATE AGGREGATE "migration_full_01".sum(boolean) (
  SFUNC = "migration_full_01".pghl_sum_bool_state,
  STYPE = bigint
);
