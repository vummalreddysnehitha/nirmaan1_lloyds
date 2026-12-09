BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('School Adoption', 'asha.demo@example.invalid'),
      ('Skill Development', 'meera.demo@example.invalid'),
      ('Community Health Program', 'inclusive.demo@example.invalid'),
      ('Infrastructure Support to Government Hospitals', 'hospital.demo@example.invalid')
    ) AS sample(program, email)
    WHERE (SELECT count(*) FROM program WHERE name = sample.program) <> 1
       OR (SELECT count(*) FROM beneficiary WHERE email = sample.email) <> 1
  ) THEN
    RAISE EXCEPTION 'Expected one of each example program and beneficiary; apply the example seed first';
  END IF;
  IF EXISTS (SELECT 1 FROM donor WHERE name IN ('[DEMO] Asha Community Foundation', '[DEMO] Sunrise Giving Trust', '[DEMO] Samarth Contributors') GROUP BY name HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Duplicate demo donor names found; resolve before seeding';
  END IF;
END
$$;

INSERT INTO donor (name, associated_since)
SELECT sample.name, DATE '2024-01-01'
FROM (VALUES ('[DEMO] Asha Community Foundation'), ('[DEMO] Sunrise Giving Trust'), ('[DEMO] Samarth Contributors')) AS sample(name)
WHERE NOT EXISTS (SELECT 1 FROM donor d WHERE d.name = sample.name);

INSERT INTO donation (donor_id, amount, donated_on)
SELECT d.id, sample.amount, DATE '2025-01-01'
FROM (VALUES
  ('[DEMO] Asha Community Foundation', 300000.00::numeric),
  ('[DEMO] Sunrise Giving Trust', 200000.00::numeric),
  ('[DEMO] Samarth Contributors', 150000.00::numeric)
) AS sample(name, amount)
JOIN donor d ON d.name = sample.name
WHERE NOT EXISTS (SELECT 1 FROM donation n WHERE n.donor_id = d.id AND n.amount = sample.amount AND n.donated_on = DATE '2025-01-01');

INSERT INTO enrollment (beneficiary_id, program_id, status, start_date)
SELECT b.id, p.id, 'active', DATE '2025-01-01'
FROM beneficiary b CROSS JOIN program p
WHERE b.email = 'meera.demo@example.invalid' AND p.name = 'Skill Development'
  AND NOT EXISTS (SELECT 1 FROM enrollment e WHERE e.beneficiary_id = b.id AND e.program_id = p.id AND lower(trim(e.status)) = 'active');

INSERT INTO program_spending (enrollment_id, amount, spent_on, description)
SELECT e.id, sample.amount, e.start_date, sample.description
FROM (VALUES
  ('School Adoption', 'asha.demo@example.invalid', 50000.00::numeric, '[DEMO] School learning materials'),
  ('Skill Development', 'meera.demo@example.invalid', 75000.00::numeric, '[DEMO] Skill training support'),
  ('Community Health Program', 'inclusive.demo@example.invalid', 60000.00::numeric, '[DEMO] Community health support'),
  ('Infrastructure Support to Government Hospitals', 'hospital.demo@example.invalid', 110000.00::numeric, '[DEMO] Hospital infrastructure support')
) AS sample(program, email, amount, description)
JOIN program p ON p.name = sample.program
JOIN beneficiary b ON b.email = sample.email
JOIN LATERAL (
  SELECT id, start_date FROM enrollment
  WHERE beneficiary_id = b.id AND program_id = p.id AND start_date <= CURRENT_DATE
  ORDER BY id LIMIT 1
) e ON true
WHERE NOT EXISTS (SELECT 1 FROM program_spending s WHERE s.description = sample.description);

DO $$
BEGIN
  IF (SELECT count(*) FROM program_spending WHERE description IN
    ('[DEMO] School learning materials', '[DEMO] Skill training support',
     '[DEMO] Community health support', '[DEMO] Hospital infrastructure support')) <> 4 THEN
    RAISE EXCEPTION 'Expected one demo spending record per program';
  END IF;
  IF (SELECT COALESCE(sum(amount), 0) FROM program_spending) >
     (SELECT COALESCE(sum(amount), 0) FROM donation) THEN
    RAISE EXCEPTION 'Demo spending exceeds the shared donation pool';
  END IF;
END
$$;

COMMIT;
