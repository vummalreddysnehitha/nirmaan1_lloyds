BEGIN;

CREATE TABLE IF NOT EXISTS placement_outcome (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  enrollment_id BIGINT NOT NULL UNIQUE REFERENCES enrollment(id),
  placement_date DATE NOT NULL,
  employer VARCHAR(200) NOT NULL CHECK (length(trim(employer)) > 0),
  job_title VARCHAR(200) NOT NULL CHECK (length(trim(job_title)) > 0),
  is_demo BOOLEAN NOT NULL DEFAULT false
);

COMMIT;
