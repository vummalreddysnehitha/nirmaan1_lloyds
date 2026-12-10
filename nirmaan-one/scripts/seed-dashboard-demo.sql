-- Fictional demo data so the dashboard has enough records to read well.
-- Every row is marked as demo: emails end in @example.invalid, government IDs are flagged
-- government_id_is_demo, donors are prefixed [DEMO] and placements set is_demo.
-- Safe to re-run: it does nothing if the demo marker beneficiary already exists.
-- Apply after the other seed scripts in this folder.
BEGIN;

DO $$
DECLARE
  first_names text[] := ARRAY['Priya','Arjun','Kavya','Rahul','Sneha','Vikram','Ananya','Karthik','Divya','Rohan',
    'Pooja','Suresh','Neha','Imran','Fatima','Manoj','Deepika','Aakash','Swathi','Naveen',
    'Harini','Sanjay','Bhavana','Ajay','Shreya','Ganesh','Nisha','Varun','Keerthi','Abdul',
    'Ramya','Kiran','Sunita','Prakash','Meena','Tarun','Lavanya','Rajesh','Anjali','Yusuf',
    'Revathi','Mohan','Sana','Vijay','Pavithra','Ashok','Geetha','Nikhil','Jyothi','Farhan',
    'Usha','Sai','Rekha','Dinesh','Aisha','Gopal','Madhavi','Ravi','Chitra','Hari',
    'Shalini','Prasad','Uma','Teja','Kalpana','Arun','Zoya','Venkat','Padma','Siddharth'];
  last_names text[] := ARRAY['Reddy','Sharma','Iyer','Khan','Nair','Patil','Das','Rao','Singh','Pillai',
    'Gupta','Menon','Joshi','Shaikh','Kumar','Banerjee','Naidu','Verma','Mehta','Hegde'];
  cities text[] := ARRAY['Hyderabad','Hyderabad','Hyderabad','Bengaluru','Bengaluru','Bengaluru','Chennai','Chennai',
    'Mumbai','Mumbai','Delhi','Pune','Kolkata','Raichur','Visakhapatnam'];
  courses text[] := ARRAY['Tailoring','General Duty Assistant (GDA)','Data Analytics','Digital Skills','Full Stack Java',
    'Tally Prime with GST','Beautician','Retail Sales Associate','Electric Auto Training (for women)',
    'Employability & Soft Skills','Medical Laboratory Technician (MLT)','CRM / Domestic Data Entry Operator',
    'AI / Machine Learning with Python','Banking, Financial Services & Insurance (BFSI)','Food & Beverage Services',
    'Women in AI Skills & Employability (WAISE)','Web & Mobile Application Development',
    'Information Technology Enabled Services (ITeS)','Painting','Entrepreneurship Development Programme'];
  employers text[] := ARRAY['Apollo Hospitals','Infosys BPM','Reliance Retail','Tata Consultancy Services','Wipro',
    'Big Bazaar','Taj Hotels','HDFC Bank','Lakmé Salon','Mahindra Electric','Zomato','Raymond Garments'];
  jobs text[] := ARRAY['Patient care assistant','Process associate','Retail associate','Trainee developer','Data entry operator',
    'Sales associate','Service staff','Customer service executive','Beauty therapist','EV technician','Accounts assistant','Tailor'];
  sa_id bigint; sd_id bigint; ih_id bigint; ch_id bigint; hosp_id bigint;
  b_id bigint; e_id bigint; c_id bigint;
  i int; age int; city text; course text; status text; start_d date; exit_d date;
  edu text; gender text;
BEGIN
  IF EXISTS (SELECT 1 FROM beneficiary WHERE email = 'dash.demo.1@example.invalid') THEN
    RAISE NOTICE 'Dashboard demo data already present; skipping';
    RETURN;
  END IF;

  SELECT id INTO STRICT sa_id FROM program WHERE name = 'School Adoption';
  SELECT id INTO STRICT sd_id FROM program WHERE name = 'Skill Development';
  SELECT id INTO STRICT ih_id FROM program WHERE name = 'Impact Hiring (placement drive)';
  SELECT id INTO STRICT ch_id FROM program WHERE name = 'Community Health Program';
  SELECT id INTO STRICT hosp_id FROM program WHERE name = 'Infrastructure Support to Government Hospitals';

  FOR i IN 1..72 LOOP
    city := cities[1 + (i * 7) % array_length(cities, 1)];
    gender := CASE WHEN i % 5 IN (0, 2, 4) THEN 'female' ELSE 'male' END;

    IF i % 3 = 0 THEN
      -- School-age child supported through School Adoption
      age := 10 + (i % 7);
      edu := CASE WHEN age >= 15 THEN 'grade_10' WHEN age >= 12 THEN 'middle' ELSE 'primary' END;
    ELSE
      -- Young adult in skilling
      age := 18 + (i % 11);
      edu := (ARRAY['grade_10','grade_12','grade_12','iti_diploma','undergraduate','graduate'])[1 + i % 6];
    END IF;

    INSERT INTO beneficiary (name, date_of_birth, email, city, country, government_id, government_id_is_demo,
                             gender, education_level, is_stem)
    VALUES (first_names[1 + (i - 1) % array_length(first_names, 1)] || ' ' || last_names[1 + (i * 3) % array_length(last_names, 1)],
            (CURRENT_DATE - make_interval(years => age, days => (i * 37) % 300))::date,
            'dash.demo.' || i || '@example.invalid', city, 'India',
            lpad((8100000000 + i)::text, 10, '0'), true,
            gender, edu, CASE WHEN edu IN ('undergraduate','graduate') THEN i % 2 = 0 ELSE NULL END)
    RETURNING id INTO b_id;

    IF i % 3 = 0 THEN
      start_d := CURRENT_DATE - (120 + (i * 13) % 600);
      INSERT INTO enrollment (beneficiary_id, program_id, status, start_date)
      VALUES (b_id, sa_id, 'active', start_d) RETURNING id INTO e_id;
      INSERT INTO program_spending (enrollment_id, amount, spent_on, description)
      VALUES (e_id, 12000 + (i % 6) * 2500, start_d + 15, 'School fees, books and uniform');
      INSERT INTO milestone (enrollment_id, milestone_date, description)
      VALUES (e_id, start_d + 90, 'Attendance above 85% this term');
      CONTINUE;
    END IF;

    -- Skill Development umbrella enrollment plus a specific course
    course := courses[1 + (i * 7) % array_length(courses, 1)];
    SELECT id INTO STRICT c_id FROM program WHERE name = course;
    start_d := CURRENT_DATE - (60 + (i * 17) % 540);
    status := CASE WHEN i % 4 = 1 OR i % 7 = 0 THEN 'completed' ELSE 'active' END;
    exit_d := CASE WHEN status = 'completed' THEN LEAST(start_d + 120, CURRENT_DATE - 10) END;

    INSERT INTO enrollment (beneficiary_id, program_id, status, start_date, exit_date)
    VALUES (b_id, sd_id, status, start_d, exit_d);

    INSERT INTO enrollment (beneficiary_id, program_id, status, start_date, exit_date)
    VALUES (b_id, c_id, status, start_d, exit_d) RETURNING id INTO e_id;
    INSERT INTO program_spending (enrollment_id, amount, spent_on, description)
    VALUES (e_id, 18000 + (i % 8) * 4000, start_d + 10, 'Course fees, materials and stipend for ' || course);
    INSERT INTO milestone (enrollment_id, milestone_date, description)
    VALUES (e_id, start_d + 45, 'Mid-course assessment passed');

    IF status = 'completed' THEN
      INSERT INTO milestone (enrollment_id, milestone_date, description)
      VALUES (e_id, exit_d, 'Course completed with certificate');
      -- Most completers are placed through an Impact Hiring drive
      IF i % 5 <> 3 THEN
        INSERT INTO enrollment (beneficiary_id, program_id, status, start_date, exit_date)
        VALUES (b_id, ih_id, 'completed', exit_d, LEAST(exit_d + 30, CURRENT_DATE)) RETURNING id INTO e_id;
        INSERT INTO program_spending (enrollment_id, amount, spent_on, description)
        VALUES (e_id, 5000 + (i % 4) * 1500, exit_d + 5, 'Placement drive, interview travel and onboarding kit');
        INSERT INTO placement_outcome (enrollment_id, placement_date, employer, job_title, is_demo)
        VALUES (e_id, LEAST(exit_d + 30, CURRENT_DATE),
                employers[1 + i % array_length(employers, 1)], jobs[1 + i % array_length(jobs, 1)], true);
      END IF;
    END IF;
  END LOOP;

  -- Organizations served by community health and hospital programs
  FOR i IN 1..6 LOOP
    INSERT INTO beneficiary (name, email, city, country, government_id, government_id_is_demo, beneficiary_kind, organization_type)
    VALUES ((ARRAY['Sneha Old Age Home','Asha Kiran Children''s Home','Primary Health Centre, Ward 12',
                   'Seva Disability Care Centre','Area Government Hospital','Navjeevan Senior Living'])[i],
            'dash.demo.org.' || i || '@example.invalid',
            (ARRAY['Hyderabad','Bengaluru','Chennai','Pune','Raichur','Mumbai'])[i], 'India',
            lpad((8200000000 + i)::text, 10, '0'), true, 'organization',
            (ARRAY['Older persons home','Children''s home','Primary health centre','Disability support home',
                   'Government hospital','Older persons home'])[i])
    RETURNING id INTO b_id;
    start_d := CURRENT_DATE - (90 + i * 60);
    INSERT INTO enrollment (beneficiary_id, program_id, status, start_date)
    VALUES (b_id, CASE WHEN i IN (3, 5) THEN hosp_id ELSE ch_id END, 'active', start_d) RETURNING id INTO e_id;
    INSERT INTO program_spending (enrollment_id, amount, spent_on, description)
    VALUES (e_id, 45000 + i * 15000, start_d + 20,
            CASE WHEN i IN (3, 5) THEN 'Medical equipment and ward upgrades' ELSE 'Health camps and medicines' END);
  END LOOP;

  -- More donors so the pooled fund is healthier
  INSERT INTO donor (name, associated_since) VALUES
    ('[DEMO] Lloyds Community Fund', DATE '2023-04-01'),
    ('[DEMO] Hyderabad Tech Cares', DATE '2024-06-15'),
    ('[DEMO] Vasudha Family Trust', DATE '2022-11-01'),
    ('[DEMO] Employee Giving Circle', DATE '2025-01-10'),
    ('[DEMO] Bright Futures Foundation', DATE '2024-02-20');

  INSERT INTO donation (donor_id, amount, donated_on)
  SELECT d.id, v.amount, v.donated_on
  FROM (VALUES
    ('[DEMO] Lloyds Community Fund', 1800000.00, CURRENT_DATE - 400),
    ('[DEMO] Lloyds Community Fund', 800000.00, CURRENT_DATE - 120),
    ('[DEMO] Hyderabad Tech Cares', 650000.00, CURRENT_DATE - 300),
    ('[DEMO] Vasudha Family Trust', 500000.00, CURRENT_DATE - 500),
    ('[DEMO] Vasudha Family Trust', 250000.00, CURRENT_DATE - 60),
    ('[DEMO] Employee Giving Circle', 180000.00, CURRENT_DATE - 200),
    ('[DEMO] Employee Giving Circle', 120000.00, CURRENT_DATE - 30),
    ('[DEMO] Bright Futures Foundation', 950000.00, CURRENT_DATE - 250)
  ) AS v(name, amount, donated_on)
  JOIN donor d ON d.name = v.name;
END
$$;

COMMIT;
