BEGIN;

LOCK TABLE beneficiary IN ACCESS EXCLUSIVE MODE;

ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS created_at_is_demo boolean NOT NULL DEFAULT false;

-- Existing creation dates were not recorded; these dates are fictional.
UPDATE beneficiary
SET created_at = (DATE '2022-01-01' + (id % 1095)::integer)::timestamp AT TIME ZONE 'Asia/Kolkata',
    created_at_is_demo = true
WHERE created_at IS NULL;

ALTER TABLE beneficiary ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE beneficiary ALTER COLUMN created_at SET NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'beneficiary'
      AND column_name = 'public_id' AND is_generated = 'ALWAYS'
  ) THEN
    ALTER TABLE beneficiary ALTER COLUMN public_id DROP EXPRESSION;
    UPDATE beneficiary SET public_id = NULL;
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION generate_beneficiary_public_id(creation_year integer)
RETURNS text LANGUAGE plpgsql VOLATILE AS $$
DECLARE
  width integer := 3;
  lower_bound bigint := 0;
  upper_bound bigint := 999;
  candidate text;
BEGIN
  IF creation_year < 1 OR creation_year > 9999 THEN
    RAISE EXCEPTION 'Beneficiary creation year is outside the supported range';
  END IF;
  PERFORM pg_advisory_xact_lock(190023, creation_year);
  LOOP
    SELECT 'N-' || lpad(creation_year::text, 4, '0') || lpad(n::text, width, '0')
    INTO candidate
    FROM generate_series(lower_bound, upper_bound) AS n
    WHERE NOT EXISTS (
      SELECT 1 FROM beneficiary b
      WHERE b.public_id = 'N-' || lpad(creation_year::text, 4, '0') || lpad(n::text, width, '0')
    )
    ORDER BY random()
    LIMIT 1;
    IF candidate IS NOT NULL THEN
      RETURN candidate;
    END IF;
    IF width = 12 THEN
      RAISE EXCEPTION 'Beneficiary ID capacity exhausted for year %', creation_year;
    END IF;
    lower_bound := upper_bound + 1;
    upper_bound := upper_bound * 10 + 9;
    width := width + 1;
  END LOOP;
END
$$;

DO $$
DECLARE
  record_row record;
BEGIN
  FOR record_row IN SELECT id, created_at FROM beneficiary
    WHERE public_id IS NULL OR public_id !~ '^N-[0-9]{7,16}$'
       OR substring(public_id FROM 3 FOR 4) <> to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY')
    ORDER BY id
  LOOP
    UPDATE beneficiary
    SET public_id = generate_beneficiary_public_id(EXTRACT(YEAR FROM record_row.created_at AT TIME ZONE 'Asia/Kolkata')::integer)
    WHERE id = record_row.id;
  END LOOP;
END
$$;

ALTER TABLE beneficiary ALTER COLUMN public_id SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS beneficiary_public_id_idx ON beneficiary (public_id);
ALTER TABLE beneficiary DROP CONSTRAINT IF EXISTS beneficiary_public_id_format;
ALTER TABLE beneficiary ADD CONSTRAINT beneficiary_public_id_format
  CHECK (public_id ~ '^N-[0-9]{7,16}$'
    AND substring(public_id FROM 3 FOR 4) = to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY'));

CREATE OR REPLACE FUNCTION assign_beneficiary_public_id()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := clock_timestamp();
    NEW.created_at_is_demo := false;
    NEW.public_id := generate_beneficiary_public_id(EXTRACT(YEAR FROM NEW.created_at AT TIME ZONE 'Asia/Kolkata')::integer);
  ELSIF NEW.public_id IS DISTINCT FROM OLD.public_id OR NEW.created_at IS DISTINCT FROM OLD.created_at
      OR NEW.created_at_is_demo IS DISTINCT FROM OLD.created_at_is_demo THEN
    RAISE EXCEPTION 'Beneficiary ID and creation date cannot be changed';
  END IF;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS beneficiary_assign_public_id ON beneficiary;
CREATE TRIGGER beneficiary_assign_public_id
  BEFORE INSERT OR UPDATE ON beneficiary
  FOR EACH ROW EXECUTE FUNCTION assign_beneficiary_public_id();

COMMIT;
