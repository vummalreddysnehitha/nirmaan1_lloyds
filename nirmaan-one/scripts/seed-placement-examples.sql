BEGIN;

INSERT INTO placement_outcome (enrollment_id, placement_date, employer, job_title, is_demo)
SELECT e.id, GREATEST(e.start_date, CURRENT_DATE - 60), 'Fictional employer',
       'Demo placement', true
FROM enrollment e
JOIN beneficiary b ON b.id = e.beneficiary_id
JOIN program p ON p.id = e.program_id
WHERE b.email IN ('asha.demo@example.invalid', 'meera.demo@example.invalid')
  AND p.name = 'School Adoption'
  AND e.start_date <= CURRENT_DATE
ON CONFLICT (enrollment_id) DO NOTHING;

COMMIT;
