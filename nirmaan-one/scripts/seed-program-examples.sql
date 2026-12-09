BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM (VALUES
      ('School Adoption'),
      ('Infrastructure Support to Government Hospitals'),
      ('Community Health Program')
    ) AS expected(name)
    WHERE (SELECT count(*) FROM program p WHERE p.name = expected.name) <> 1
  ) THEN
    RAISE EXCEPTION 'Expected exactly one of each example program; apply program-areas.sql first';
  END IF;
END
$$;

INSERT INTO beneficiary (name, date_of_birth, email, beneficiary_kind, organization_type, city, country, government_id, government_id_is_demo)
SELECT sample.name, sample.date_of_birth, sample.email, sample.kind, sample.organization_type, sample.city, 'India', sample.government_id, true
FROM (VALUES
  ('Meera Demo', DATE '2004-04-10', 'meera.demo@example.invalid', 'person', NULL, 'Hyderabad', '9000000005'),
  ('Lakshmi Demo', DATE '2001-08-21', 'lakshmi.demo@example.invalid', 'person', NULL, 'Chennai', '9000000009'),
  ('Demo District Government Hospital', NULL, 'hospital.demo@example.invalid', 'organization', 'Government hospital', 'Hyderabad', '9000000008'),
  ('Demo Inclusive Living Centre', NULL, 'inclusive.demo@example.invalid', 'organization', 'Disability support home', 'Bengaluru', '9000000007'),
  ('Demo Senior Care Home', NULL, 'senior.demo@example.invalid', 'organization', 'Older persons home', 'Chennai', '9000000006'),
  ('Demo Children''s Care Home', NULL, 'children.demo@example.invalid', 'organization', 'Children''s home', 'Mumbai', '9000000010')
) AS sample(name, date_of_birth, email, kind, organization_type, city, government_id)
WHERE NOT EXISTS (SELECT 1 FROM beneficiary b WHERE b.email = sample.email);

INSERT INTO enrollment (beneficiary_id, program_id, status, start_date, exit_date)
SELECT b.id, p.id, sample.status, sample.start_date, sample.exit_date
FROM (VALUES
  ('meera.demo@example.invalid', 'School Adoption', 'completed', DATE '2020-06-01', DATE '2023-03-31'),
  ('lakshmi.demo@example.invalid', 'School Adoption', 'active', DATE '2024-06-01', NULL::date),
  ('hospital.demo@example.invalid', 'Infrastructure Support to Government Hospitals', 'active', DATE '2025-01-15', NULL::date),
  ('inclusive.demo@example.invalid', 'Community Health Program', 'active', DATE '2025-02-01', NULL::date),
  ('senior.demo@example.invalid', 'Community Health Program', 'active', DATE '2025-03-01', NULL::date),
  ('children.demo@example.invalid', 'Community Health Program', 'active', DATE '2025-04-01', NULL::date)
) AS sample(email, program_name, status, start_date, exit_date)
JOIN beneficiary b ON b.email = sample.email
JOIN program p ON p.name = sample.program_name
WHERE NOT EXISTS (SELECT 1 FROM enrollment e WHERE e.beneficiary_id = b.id AND e.program_id = p.id);

INSERT INTO milestone (enrollment_id, milestone_date, description)
SELECT e.id, sample.milestone_date, sample.description
FROM (VALUES
  ('hospital.demo@example.invalid', 'Infrastructure Support to Government Hospitals', DATE '2025-06-01', 'Infrastructure needs assessment completed'),
  ('inclusive.demo@example.invalid', 'Community Health Program', DATE '2025-06-15', 'Community health assessment completed'),
  ('senior.demo@example.invalid', 'Community Health Program', DATE '2025-07-01', 'Health outreach session conducted'),
  ('children.demo@example.invalid', 'Community Health Program', DATE '2025-07-15', 'Health awareness session conducted')
) AS sample(email, program_name, milestone_date, description)
JOIN beneficiary b ON b.email = sample.email
JOIN program p ON p.name = sample.program_name
JOIN enrollment e ON e.beneficiary_id = b.id AND e.program_id = p.id
WHERE NOT EXISTS (SELECT 1 FROM milestone m WHERE m.enrollment_id = e.id AND m.milestone_date = sample.milestone_date AND m.description = sample.description);

COMMIT;
