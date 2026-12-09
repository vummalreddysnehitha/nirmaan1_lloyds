BEGIN;

CREATE TABLE IF NOT EXISTS donor (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  associated_since DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS donation (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  donor_id BIGINT NOT NULL REFERENCES donor(id),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  donated_on DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS program_spending (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  enrollment_id BIGINT NOT NULL REFERENCES enrollment(id),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  spent_on DATE NOT NULL,
  description TEXT NOT NULL CHECK (length(trim(description)) > 0)
);

CREATE INDEX IF NOT EXISTS donation_donor_idx ON donation (donor_id);
CREATE INDEX IF NOT EXISTS program_spending_enrollment_idx ON program_spending (enrollment_id);

COMMIT;
