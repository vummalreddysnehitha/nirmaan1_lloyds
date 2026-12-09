BEGIN;

ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS country VARCHAR(100);
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS government_id VARCHAR(10);
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS government_id_is_demo BOOLEAN NOT NULL DEFAULT false;

UPDATE beneficiary b
SET city = COALESCE(b.city, sample.city),
    country = COALESCE(b.country, 'India'),
    government_id_is_demo = CASE WHEN b.government_id IS NULL THEN true ELSE b.government_id_is_demo END,
    government_id = COALESCE(b.government_id, sample.government_id)
FROM (VALUES
  (1::bigint, 'Ananya Kumar', 'Hyderabad', '9000000001'),
  (2, 'Asha Demo', 'Hyderabad', '9000000002'),
  (3, 'Ravi Demo', 'Bengaluru', '9000000003'),
  (5, 'Meera Demo', 'Hyderabad', '9000000005'),
  (6, 'Demo Senior Care Home', 'Chennai', '9000000006'),
  (7, 'Demo Inclusive Living Centre', 'Bengaluru', '9000000007'),
  (8, 'Demo District Government Hospital', 'Hyderabad', '9000000008'),
  (9, 'Lakshmi Demo', 'Chennai', '9000000009'),
  (10, 'Demo Children''s Care Home', 'Mumbai', '9000000010')
) AS sample(id, name, city, government_id)
WHERE b.id = sample.id AND b.name = sample.name;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiary_location_id_valid' AND conrelid = 'beneficiary'::regclass) THEN
    ALTER TABLE beneficiary ADD CONSTRAINT beneficiary_location_id_valid CHECK (
      city IS NOT NULL AND length(trim(city)) BETWEEN 1 AND 100
      AND country IS NOT NULL AND country = 'India'
      AND government_id IS NOT NULL AND government_id ~ '^[0-9]{10}$'
    ) NOT VALID;
  END IF;
END
$$;

COMMIT;
