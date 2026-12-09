BEGIN;

CREATE TABLE IF NOT EXISTS program_area (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(200) NOT NULL UNIQUE
);

ALTER TABLE program ADD COLUMN IF NOT EXISTS area_id BIGINT REFERENCES program_area(id);
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS beneficiary_kind VARCHAR(20) NOT NULL DEFAULT 'person';
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS organization_type VARCHAR(100);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiary_kind_valid' AND conrelid = 'beneficiary'::regclass) THEN
    ALTER TABLE beneficiary ADD CONSTRAINT beneficiary_kind_valid
      CHECK (beneficiary_kind IN ('person', 'organization'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiary_organization_fields_valid' AND conrelid = 'beneficiary'::regclass) THEN
    ALTER TABLE beneficiary ADD CONSTRAINT beneficiary_organization_fields_valid
      CHECK ((beneficiary_kind = 'person' AND organization_type IS NULL)
          OR (beneficiary_kind = 'organization' AND organization_type IS NOT NULL AND date_of_birth IS NULL));
  END IF;
  IF EXISTS (
    SELECT name FROM program
    WHERE name IN ('School Adoption', 'Skill Development', 'Infrastructure Support to Government Hospitals', 'Community Health Program')
    GROUP BY name HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate program names detected; resolve them before applying this migration';
  END IF;
END
$$;

INSERT INTO program_area (name)
VALUES ('Holistic Education'), ('Health & Well-being')
ON CONFLICT (name) DO NOTHING;

INSERT INTO program (name, type, area_id)
SELECT item.name, item.type, area.id
FROM (VALUES
  ('Infrastructure Support to Government Hospitals', 'Hospital Infrastructure', 'Health & Well-being'),
  ('Community Health Program', 'Community Health', 'Health & Well-being')
) AS item(name, type, area_name)
JOIN program_area area ON area.name = item.area_name
WHERE NOT EXISTS (SELECT 1 FROM program p WHERE p.name = item.name);

UPDATE program p SET area_id = area.id
FROM program_area area
WHERE (p.name IN ('School Adoption', 'Skill Development') AND area.name = 'Holistic Education')
   OR (p.name IN ('Infrastructure Support to Government Hospitals', 'Community Health Program') AND area.name = 'Health & Well-being');

COMMIT;
