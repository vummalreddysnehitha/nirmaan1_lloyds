BEGIN;

DO $$
BEGIN
  IF (SELECT count(*) FROM program WHERE name = 'School Adoption') <> 1
     OR (SELECT count(*) FROM program WHERE name = 'Skill Development') <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one School Adoption and one Skill Development program';
  END IF;
END
$$;

INSERT INTO beneficiary (name, date_of_birth, email, city, country, government_id, government_id_is_demo)
SELECT sample.name, sample.date_of_birth, sample.email, sample.city, 'India', sample.government_id, true
FROM (
  VALUES
    ('Asha Demo', (CURRENT_DATE - INTERVAL '20 years')::date, 'asha.demo@example.invalid', 'Hyderabad', '9000000002'),
    ('Ravi Demo', (CURRENT_DATE - INTERVAL '16 years')::date, 'ravi.demo@example.invalid', 'Bengaluru', '9000000003')
) AS sample(name, date_of_birth, email, city, government_id)
WHERE NOT EXISTS (
  SELECT 1 FROM beneficiary b WHERE b.email = sample.email
);

INSERT INTO enrollment (beneficiary_id, program_id, status, start_date, exit_date)
SELECT b.id, p.id, 'completed', CURRENT_DATE - 730, CURRENT_DATE - 365
FROM beneficiary b
JOIN program p ON p.name = 'School Adoption'
WHERE b.email IN ('asha.demo@example.invalid', 'ravi.demo@example.invalid')
  AND NOT EXISTS (
    SELECT 1 FROM enrollment e WHERE e.beneficiary_id = b.id AND e.program_id = p.id
  );

COMMIT;
