BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('School Adoption'), ('Skill Development'),
      ('Infrastructure Support to Government Hospitals'), ('Community Health Program')
    ) AS expected(name)
    WHERE (SELECT count(*) FROM program p WHERE p.name = expected.name) <> 1
  ) THEN
    RAISE EXCEPTION 'Expected exactly one of each example program';
  END IF;
END
$$;

INSERT INTO program_city (program_id, city)
SELECT p.id, sample.city
FROM (VALUES
  ('School Adoption', 'Hyderabad'), ('School Adoption', 'Bengaluru'), ('School Adoption', 'Chennai'),
  ('Skill Development', 'Hyderabad'), ('Skill Development', 'Bengaluru'), ('Skill Development', 'Chennai'),
  ('Infrastructure Support to Government Hospitals', 'Hyderabad'),
  ('Community Health Program', 'Bengaluru'), ('Community Health Program', 'Chennai'), ('Community Health Program', 'Mumbai')
) AS sample(program, city)
JOIN program p ON p.name = sample.program
ON CONFLICT DO NOTHING;

COMMIT;
