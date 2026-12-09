BEGIN;

ALTER TABLE beneficiary
  ADD COLUMN IF NOT EXISTS public_id TEXT GENERATED ALWAYS AS ('N-' || id::text) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS beneficiary_public_id_idx ON beneficiary (public_id);

COMMIT;
