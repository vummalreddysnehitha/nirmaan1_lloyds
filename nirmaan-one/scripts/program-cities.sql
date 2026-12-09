BEGIN;

ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS interests_education TEXT;

CREATE TABLE IF NOT EXISTS program_city (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  program_id BIGINT NOT NULL REFERENCES program(id),
  city VARCHAR(100) NOT NULL CHECK (length(trim(city)) BETWEEN 1 AND 100)
);

CREATE UNIQUE INDEX IF NOT EXISTS program_city_name_idx
  ON program_city (program_id, lower(trim(city)));

CREATE UNIQUE INDEX IF NOT EXISTS enrollment_one_active_idx
  ON enrollment (beneficiary_id, program_id)
  WHERE lower(trim(status)) = 'active';

COMMIT;
