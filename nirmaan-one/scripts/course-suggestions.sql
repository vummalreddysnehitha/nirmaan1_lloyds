-- Nirmaan Skills courses and course-suggestion fields.
-- Generated from lib/course-suggestions/ruleset.js and offerings.json (snapshot of nirmaanskills.org, Dec 2026).
-- Safe to rerun: columns, constraints, programs and cities are only added when missing.
-- Run after program-areas.sql and program-cities.sql.
BEGIN;

-- Optional beneficiary fields used by the course-suggestion rules. NULL means unknown.
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS gender VARCHAR(20);
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS education_level VARCHAR(40);
ALTER TABLE beneficiary ADD COLUMN IF NOT EXISTS is_stem BOOLEAN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiary_gender_valid' AND conrelid = 'beneficiary'::regclass) THEN
    ALTER TABLE beneficiary ADD CONSTRAINT beneficiary_gender_valid
      CHECK (gender IS NULL OR gender IN ('female', 'male', 'other'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'beneficiary_education_level_valid' AND conrelid = 'beneficiary'::regclass) THEN
    ALTER TABLE beneficiary ADD CONSTRAINT beneficiary_education_level_valid
      CHECK (education_level IS NULL OR education_level IN ('no_formal_education', 'primary', 'middle', 'grade_10', 'grade_12', 'iti_diploma', 'undergraduate', 'graduate', 'postgraduate'));
  END IF;
END
$$;

INSERT INTO program_area (name) VALUES ('Nirmaan Skills courses') ON CONFLICT (name) DO NOTHING;

INSERT INTO program (name, type, area_id)
SELECT item.name, item.type, area.id
FROM (VALUES
  ('Women in AI Skills & Employability (WAISE)', 'AI, data & software'),
  ('Information Technology Enabled Services (ITeS)', 'IT-Enabled Services'),
  ('Data Analytics', 'AI, data & software'),
  ('Full Stack Java', 'AI, data & software'),
  ('Web & Mobile Application Development', 'AI, data & software'),
  ('AI / Machine Learning with Python', 'AI, data & software'),
  ('Impact Hiring (placement drive)', 'Impact Hiring / placement'),
  ('Banking, Financial Services & Insurance (BFSI)', 'Banking, finance & accounting'),
  ('Tally Prime with GST', 'Banking, finance & accounting'),
  ('Investment Management & Financial Literacy', 'Banking, finance & accounting'),
  ('Retail Sales Associate', 'Retail'),
  ('CRM / Domestic Data Entry Operator', 'IT-Enabled Services'),
  ('Beautician', 'Vocational trades'),
  ('Tailoring', 'Vocational trades'),
  ('Painting', 'Vocational trades'),
  ('Electric Auto Training (for women)', 'Vocational trades'),
  ('Entrepreneurship Development Programme', 'Entrepreneurship'),
  ('General Duty Assistant (GDA)', 'Healthcare & hospitality'),
  ('Medical Laboratory Technician (MLT)', 'Healthcare & hospitality'),
  ('Food & Beverage Services', 'Healthcare & hospitality'),
  ('Digital Skills', 'Digital skills'),
  ('Employability & Soft Skills', 'Employability / soft skills')
) AS item(name, type)
JOIN program_area area ON area.name = 'Nirmaan Skills courses'
WHERE NOT EXISTS (SELECT 1 FROM program p WHERE p.name = item.name);

-- Cities with at least one published centre for each course.
INSERT INTO program_city (program_id, city)
SELECT p.id, item.city
FROM (VALUES
  ('Women in AI Skills & Employability (WAISE)', 'Bengaluru'),
  ('Women in AI Skills & Employability (WAISE)', 'Chennai'),
  ('Women in AI Skills & Employability (WAISE)', 'Delhi NCR'),
  ('Women in AI Skills & Employability (WAISE)', 'Hyderabad'),
  ('Women in AI Skills & Employability (WAISE)', 'Pune'),
  ('Information Technology Enabled Services (ITeS)', 'Bengaluru'),
  ('Information Technology Enabled Services (ITeS)', 'Bhubaneswar'),
  ('Information Technology Enabled Services (ITeS)', 'Chennai'),
  ('Information Technology Enabled Services (ITeS)', 'Coimbatore'),
  ('Information Technology Enabled Services (ITeS)', 'Delhi NCR'),
  ('Information Technology Enabled Services (ITeS)', 'Gulbarga'),
  ('Information Technology Enabled Services (ITeS)', 'Hyderabad'),
  ('Information Technology Enabled Services (ITeS)', 'Indore'),
  ('Information Technology Enabled Services (ITeS)', 'Kochi'),
  ('Information Technology Enabled Services (ITeS)', 'Lucknow'),
  ('Information Technology Enabled Services (ITeS)', 'Mahabubnagar'),
  ('Information Technology Enabled Services (ITeS)', 'Mumbai'),
  ('Information Technology Enabled Services (ITeS)', 'Pune'),
  ('Information Technology Enabled Services (ITeS)', 'Raipur'),
  ('Information Technology Enabled Services (ITeS)', 'Visakhapatnam'),
  ('Information Technology Enabled Services (ITeS)', 'Warangal'),
  ('Data Analytics', 'Ahmedabad'),
  ('Data Analytics', 'Delhi NCR'),
  ('Data Analytics', 'Hyderabad'),
  ('Data Analytics', 'Kochi'),
  ('Data Analytics', 'Rajkot'),
  ('Data Analytics', 'Surat'),
  ('Data Analytics', 'Vadodara'),
  ('Full Stack Java', 'Bengaluru'),
  ('Full Stack Java', 'Bhubaneswar'),
  ('Full Stack Java', 'Chennai'),
  ('Full Stack Java', 'Hyderabad'),
  ('Full Stack Java', 'Pune'),
  ('Full Stack Java', 'Visakhapatnam'),
  ('Web & Mobile Application Development', 'Hyderabad'),
  ('Web & Mobile Application Development', 'Pune'),
  ('AI / Machine Learning with Python', 'Ahmedabad'),
  ('AI / Machine Learning with Python', 'Bengaluru'),
  ('AI / Machine Learning with Python', 'Bhubaneswar'),
  ('AI / Machine Learning with Python', 'Coimbatore'),
  ('AI / Machine Learning with Python', 'Hyderabad'),
  ('AI / Machine Learning with Python', 'Indore'),
  ('AI / Machine Learning with Python', 'Nagpur'),
  ('AI / Machine Learning with Python', 'Wargal'),
  ('Impact Hiring (placement drive)', 'Aurangabad'),
  ('Impact Hiring (placement drive)', 'Bengaluru'),
  ('Impact Hiring (placement drive)', 'Bhubaneswar'),
  ('Impact Hiring (placement drive)', 'Chandigarh'),
  ('Impact Hiring (placement drive)', 'Chennai'),
  ('Impact Hiring (placement drive)', 'Coimbatore'),
  ('Impact Hiring (placement drive)', 'Cuttack'),
  ('Impact Hiring (placement drive)', 'Delhi NCR'),
  ('Impact Hiring (placement drive)', 'Gujarat'),
  ('Impact Hiring (placement drive)', 'Hyderabad'),
  ('Impact Hiring (placement drive)', 'Kerala'),
  ('Impact Hiring (placement drive)', 'Mahabubnagar'),
  ('Impact Hiring (placement drive)', 'Maharashtra'),
  ('Impact Hiring (placement drive)', 'Mumbai'),
  ('Impact Hiring (placement drive)', 'Raipur'),
  ('Impact Hiring (placement drive)', 'Tamil Nadu'),
  ('Impact Hiring (placement drive)', 'Uttar Pradesh'),
  ('Impact Hiring (placement drive)', 'Vijayawada'),
  ('Impact Hiring (placement drive)', 'Visakhapatnam'),
  ('Banking, Financial Services & Insurance (BFSI)', 'Bengaluru'),
  ('Banking, Financial Services & Insurance (BFSI)', 'Hyderabad'),
  ('Banking, Financial Services & Insurance (BFSI)', 'Lucknow'),
  ('Banking, Financial Services & Insurance (BFSI)', 'Pune'),
  ('Banking, Financial Services & Insurance (BFSI)', 'Raipur'),
  ('Tally Prime with GST', 'Ahmedabad'),
  ('Tally Prime with GST', 'Bengaluru'),
  ('Tally Prime with GST', 'Hyderabad'),
  ('Tally Prime with GST', 'Rajkot'),
  ('Tally Prime with GST', 'Surat'),
  ('Tally Prime with GST', 'Vadodara'),
  ('Investment Management & Financial Literacy', 'Bengaluru'),
  ('Investment Management & Financial Literacy', 'Guntur'),
  ('Investment Management & Financial Literacy', 'Hyderabad'),
  ('Retail Sales Associate', 'Coimbatore'),
  ('Retail Sales Associate', 'Delhi NCR'),
  ('Retail Sales Associate', 'Hyderabad'),
  ('Retail Sales Associate', 'Pune'),
  ('CRM / Domestic Data Entry Operator', 'Hyderabad'),
  ('Beautician', 'Hyderabad'),
  ('Tailoring', 'Hyderabad'),
  ('Tailoring', 'Pune'),
  ('Painting', 'Hyderabad'),
  ('Electric Auto Training (for women)', 'Bengaluru'),
  ('Entrepreneurship Development Programme', 'Hyderabad'),
  ('Entrepreneurship Development Programme', 'Mumbai'),
  ('General Duty Assistant (GDA)', 'Hyderabad'),
  ('General Duty Assistant (GDA)', 'Visakhapatnam'),
  ('Medical Laboratory Technician (MLT)', 'Hyderabad'),
  ('Medical Laboratory Technician (MLT)', 'Visakhapatnam'),
  ('Food & Beverage Services', 'Hyderabad'),
  ('Digital Skills', 'Bengaluru'),
  ('Digital Skills', 'Hyderabad'),
  ('Employability & Soft Skills', 'Ahmedabad'),
  ('Employability & Soft Skills', 'Amritsar'),
  ('Employability & Soft Skills', 'Anantapur'),
  ('Employability & Soft Skills', 'Bengaluru'),
  ('Employability & Soft Skills', 'Chennai'),
  ('Employability & Soft Skills', 'Dehradun'),
  ('Employability & Soft Skills', 'Delhi NCR'),
  ('Employability & Soft Skills', 'Gulbarga'),
  ('Employability & Soft Skills', 'Guwahati'),
  ('Employability & Soft Skills', 'Hassan'),
  ('Employability & Soft Skills', 'Hyderabad'),
  ('Employability & Soft Skills', 'Indore'),
  ('Employability & Soft Skills', 'Kanpur'),
  ('Employability & Soft Skills', 'Kochi'),
  ('Employability & Soft Skills', 'Kozhikode'),
  ('Employability & Soft Skills', 'Lucknow'),
  ('Employability & Soft Skills', 'Madurai'),
  ('Employability & Soft Skills', 'Mumbai'),
  ('Employability & Soft Skills', 'Mysuru'),
  ('Employability & Soft Skills', 'Nagpur'),
  ('Employability & Soft Skills', 'Nellore'),
  ('Employability & Soft Skills', 'Pune'),
  ('Employability & Soft Skills', 'Raichur'),
  ('Employability & Soft Skills', 'Rajkot'),
  ('Employability & Soft Skills', 'Surat'),
  ('Employability & Soft Skills', 'Thiruvananthapuram'),
  ('Employability & Soft Skills', 'Tumakuru'),
  ('Employability & Soft Skills', 'Vadodara'),
  ('Employability & Soft Skills', 'Visakhapatnam'),
  ('Employability & Soft Skills', 'Vizianagaram'),
  ('Employability & Soft Skills', 'Warangal')
) AS item(program_name, city)
JOIN program p ON p.name = item.program_name
ON CONFLICT DO NOTHING;

COMMIT;
