/**
 * NIRMAAN ONE — Course Suggestion Ruleset
 *
 * A small, human-editable rule table covering the 22 most widely offered
 * Nirmaan courses (derived from nirmaanskills.org/courses-list, 219 offerings
 * merged by canonical course). The engine in
 * ./engine.js reads this file; it contains no logic.
 *
 * HOW A RULE WORKS
 *   Hard criteria (a person must pass these to be eligible):
 *     minAge / maxAge, minEducation, gender, requiresStem, requiresFlags
 *   Progression (what makes a course a good NEXT step):
 *     buildsOn      skills the person should already have (from completed
 *                   courses or self-declared skills)
 *     entry         true = a sensible first course for someone with no history
 *     requiresPrior true = only suggest after a matching prior skill
 *     afterAnyCompletion true = placement-style course, boosted once the
 *                   person has completed any course
 *   Soft preference (ranking only, never excludes anyone):
 *     boostSegments segments that get ranked higher for this course
 *
 *   criteriaSource: 'data'    = taken from the published eligibility text
 *                   'assumed' = eligibility was blank/ambiguous on the site;
 *                               confirm with the program team before relying on it
 *
 * Education values match EDUCATION_LEVELS in ./education-levels.js:
 *   no_formal_education < primary < middle < grade_10 < grade_12
 *   < iti_diploma < undergraduate < graduate < postgraduate
 */

// ---------------------------------------------------------------------------
// People segments
// ---------------------------------------------------------------------------
export const LIFE_STAGES = Object.freeze([
  { id: 'school_student', label: 'School student', minAge: 0, maxAge: 17,
    note: 'Not yet eligible for courses; shown what they will qualify for at 18.' },
  { id: 'young_adult', label: 'Young adult', minAge: 18, maxAge: 28 },
  { id: 'working_age', label: 'Working-age adult', minAge: 29, maxAge: 40 },
  { id: 'mature_learner', label: 'Mature learner', minAge: 41, maxAge: 200,
    note: 'Few courses accept 41+; trades and entrepreneurship are favoured.' },
]);

export const EDUCATION_TIERS = Object.freeze([
  { id: 'low_literacy', label: 'Low literacy', levels: ['no_formal_education', 'primary'] },
  { id: 'school_pass', label: 'School pass (8th–12th)', levels: ['middle', 'grade_10', 'grade_12'] },
  { id: 'vocational', label: 'ITI / Diploma', levels: ['iti_diploma'] },
  { id: 'graduate', label: 'Graduate', levels: ['undergraduate', 'graduate', 'postgraduate'] },
]);

// ---------------------------------------------------------------------------
// Courses (order matters for matching course names: first match wins)
// ---------------------------------------------------------------------------
export const COURSES = Object.freeze([
  {
    id: 'waise_women_in_ai',
    name: 'Women in AI Skills & Employability (WAISE)',
    category: 'AI, data & software',
    match: /women in|waise/i,
    minAge: 18, maxAge: 30, minEducation: 'undergraduate',
    gender: 'female', requiresStem: true,
    entry: true, buildsOn: ['programming', 'computer_basics'],
    teaches: ['ai_ml', 'programming', 'communication'],
    boostSegments: ['woman', 'stem'],
    criteriaSource: 'data',
    notes: 'Offered only to STEM-background female students.',
  },
  {
    id: 'ites',
    name: 'Information Technology Enabled Services (ITeS)',
    category: 'IT-Enabled Services',
    match: /\bites\b|information technology|it enabled/i,
    minAge: 18, maxAge: 35, minEducation: 'grade_12',
    entry: true, buildsOn: ['computer_basics', 'communication', 'customer_service'],
    teaches: ['computer_basics', 'communication', 'customer_service'],
    boostSegments: ['young_adult'],
    criteriaSource: 'data',
  },
  {
    id: 'data_analytics',
    name: 'Data Analytics',
    category: 'AI, data & software',
    match: /data analy/i,
    minAge: 18, maxAge: 30, minEducation: 'grade_12',
    buildsOn: ['computer_basics', 'finance_basics', 'accounting'],
    teaches: ['data', 'computer_basics'],
    boostSegments: ['stem', 'graduate'],
    criteriaSource: 'data',
  },
  {
    id: 'full_stack_java',
    name: 'Full Stack Java',
    category: 'AI, data & software',
    match: /java|full ?st/i,
    minAge: 18, maxAge: 32, minEducation: 'undergraduate',
    requiresStem: true,
    entry: true, buildsOn: ['computer_basics'],
    teaches: ['programming', 'computer_basics'],
    boostSegments: ['stem', 'graduate'],
    criteriaSource: 'data',
  },
  {
    id: 'web_mobile',
    name: 'Web & Mobile Application Development',
    category: 'AI, data & software',
    match: /web mobile/i,
    minAge: 18, maxAge: 30, minEducation: 'undergraduate',
    requiresStem: true,
    buildsOn: ['programming', 'computer_basics'],
    teaches: ['programming', 'computer_basics'],
    boostSegments: ['stem', 'graduate'],
    criteriaSource: 'data',
  },
  {
    id: 'ai_ml',
    name: 'AI / Machine Learning with Python',
    category: 'AI, data & software',
    match: /artificial|\bai\b|python/i,
    minAge: 18, maxAge: 30, minEducation: 'undergraduate',
    requiresStem: true,
    requiresPrior: true, buildsOn: ['programming', 'data'],
    teaches: ['ai_ml', 'programming', 'data'],
    boostSegments: ['stem', 'graduate'],
    criteriaSource: 'data',
    notes: 'Needs prior programming or data skills; a coder moving up from Java or Data Analytics.',
  },
  {
    id: 'impact_hiring',
    name: 'Impact Hiring (placement drive)',
    category: 'Impact Hiring / placement',
    match: /impact|job drive|direct placement/i,
    minAge: 18, maxAge: 32, minEducation: 'grade_10',
    afterAnyCompletion: true,
    buildsOn: [],
    teaches: ['placement_ready'],
    boostSegments: ['young_adult', 'course_completer'],
    criteriaSource: 'data',
  },
  {
    id: 'bfsi',
    name: 'Banking, Financial Services & Insurance (BFSI)',
    category: 'Banking, finance & accounting',
    match: /bank|bfsi|business finance/i,
    minAge: 18, maxAge: 28, minEducation: 'grade_10',
    buildsOn: ['communication', 'finance_basics', 'customer_service'],
    teaches: ['finance_basics', 'communication', 'customer_service'],
    boostSegments: ['young_adult'],
    criteriaSource: 'data',
  },
  {
    id: 'tally_gst',
    name: 'Tally Prime with GST',
    category: 'Banking, finance & accounting',
    match: /tally|accounts/i,
    minAge: 18, maxAge: 30, minEducation: 'grade_12',
    buildsOn: ['computer_basics', 'finance_basics'],
    teaches: ['accounting', 'computer_basics', 'finance_basics'],
    boostSegments: ['working_age', 'mature_learner'],
    criteriaSource: 'data',
  },
  {
    id: 'investment_finance',
    name: 'Investment Management & Financial Literacy',
    category: 'Banking, finance & accounting',
    match: /invest|financial literacy/i,
    minAge: 18, maxAge: 28, minEducation: 'grade_12',
    buildsOn: ['finance_basics', 'accounting'],
    teaches: ['finance_basics'],
    boostSegments: ['young_adult'],
    criteriaSource: 'data',
  },
  {
    id: 'retail_sales',
    name: 'Retail Sales Associate',
    category: 'Retail',
    match: /retail/i,
    minAge: 18, maxAge: 40, minEducation: 'grade_10',
    entry: true, buildsOn: ['communication', 'customer_service'],
    teaches: ['customer_service', 'sales', 'communication'],
    boostSegments: ['school_pass'],
    criteriaSource: 'data',
  },
  {
    id: 'crm_data_entry',
    name: 'CRM / Domestic Data Entry Operator',
    category: 'IT-Enabled Services',
    match: /crm|data entry/i,
    minAge: 18, maxAge: 35, minEducation: 'grade_10',
    buildsOn: ['computer_basics', 'customer_service'],
    teaches: ['computer_basics', 'customer_service'],
    boostSegments: ['school_pass'],
    criteriaSource: 'data',
  },
  {
    id: 'beautician',
    name: 'Beautician',
    category: 'Vocational trades',
    match: /beautic/i,
    minAge: 18, maxAge: 40, minEducation: null,
    entry: true, buildsOn: [],
    teaches: ['beauty', 'vocational_trade'],
    boostSegments: ['woman', 'low_literacy'],
    criteriaSource: 'data',
    notes: 'Open to any literacy level; some centres cap age at 27.',
  },
  {
    id: 'tailoring',
    name: 'Tailoring',
    category: 'Vocational trades',
    match: /tailor/i,
    minAge: 18, maxAge: 45, minEducation: null,
    entry: true, buildsOn: [],
    teaches: ['stitching', 'vocational_trade'],
    boostSegments: ['woman', 'low_literacy', 'mature_learner'],
    criteriaSource: 'data',
  },
  {
    id: 'painting',
    name: 'Painting',
    category: 'Vocational trades',
    match: /paint/i,
    minAge: 18, maxAge: 45, minEducation: null,
    entry: true, buildsOn: [],
    teaches: ['painting', 'vocational_trade'],
    boostSegments: ['low_literacy', 'mature_learner'],
    criteriaSource: 'data',
  },
  {
    id: 'electric_auto',
    name: 'Electric Auto Training (for women)',
    category: 'Vocational trades',
    match: /electric/i,
    minAge: 18, maxAge: 40, minEducation: null,
    gender: 'female', requiresFlags: ['economicallyDisadvantaged'],
    entry: true, buildsOn: [],
    teaches: ['auto', 'vocational_trade'],
    boostSegments: ['woman', 'economically_disadvantaged'],
    criteriaSource: 'data',
    notes: 'Published for women who are widows or single parents in need of financial assistance.',
  },
  {
    id: 'entrepreneurship',
    name: 'Entrepreneurship Development Programme',
    category: 'Entrepreneurship',
    match: /entrepreneur/i,
    minAge: 18, maxAge: 45, minEducation: null,
    requiresPrior: true,
    buildsOn: ['vocational_trade', 'sales', 'accounting'],
    teaches: ['business_basics'],
    boostSegments: ['mature_learner', 'working_age', 'course_completer'],
    criteriaSource: 'data',
    notes: 'Natural next step after a trade, sales or accounts course.',
  },
  {
    id: 'general_duty_assistant',
    name: 'General Duty Assistant (GDA)',
    category: 'Healthcare & hospitality',
    match: /general duty|\bgda\b/i,
    minAge: 18, maxAge: 40, minEducation: 'middle',
    entry: true, buildsOn: [],
    teaches: ['healthcare', 'patient_care'],
    boostSegments: ['school_pass'],
    criteriaSource: 'assumed',
    notes: 'Site says Class 8–10 pass; age limit not published.',
  },
  {
    id: 'medical_lab_technician',
    name: 'Medical Laboratory Technician (MLT)',
    category: 'Healthcare & hospitality',
    match: /medical lab|\bmlt\b/i,
    minAge: 18, maxAge: 30, minEducation: 'grade_12',
    entry: true, buildsOn: ['healthcare', 'patient_care'],
    teaches: ['healthcare', 'lab'],
    boostSegments: ['school_pass', 'young_adult'],
    criteriaSource: 'assumed',
    notes: 'Site says 10+2 (Bi.P.C/M.P.C) or vocational; age limit not published.',
  },
  {
    id: 'food_beverage',
    name: 'Food & Beverage Services',
    category: 'Healthcare & hospitality',
    match: /food/i,
    minAge: 18, maxAge: 30, minEducation: 'grade_10',
    entry: true, buildsOn: ['customer_service', 'communication'],
    teaches: ['hospitality', 'customer_service'],
    boostSegments: ['young_adult', 'school_pass'],
    criteriaSource: 'assumed',
    notes: 'Eligibility blank on the site.',
  },
  {
    id: 'digital_skills',
    name: 'Digital Skills',
    category: 'Digital skills',
    match: /digital skills/i,
    minAge: 18, maxAge: 35, minEducation: 'grade_10',
    entry: true, buildsOn: [],
    teaches: ['computer_basics'],
    boostSegments: ['young_adult', 'school_pass'],
    criteriaSource: 'data',
  },
  {
    id: 'employability',
    name: 'Employability & Soft Skills',
    category: 'Employability / soft skills',
    match: /employ|emploab|soft skill|communication/i,
    minAge: 18, maxAge: 35, minEducation: 'grade_10',
    entry: true, buildsOn: [],
    teaches: ['communication', 'workplace_basics'],
    boostSegments: ['young_adult', 'graduate', 'school_pass'],
    criteriaSource: 'data',
    notes: 'The most widely offered course (about 60 offerings); a common first step.',
  },
]);

export const COURSES_BY_ID = Object.freeze(
  Object.fromEntries(COURSES.map((course) => [course.id, course]))
);

/**
 * Self-declared skills a person can state without a completed course
 * (e.g. "knows programming"). Values are skill tags used in `buildsOn`.
 */
export const SKILL_TAGS = Object.freeze([
  'programming', 'computer_basics', 'data', 'ai_ml', 'communication',
  'customer_service', 'sales', 'finance_basics', 'accounting',
  'vocational_trade', 'stitching', 'beauty', 'painting', 'healthcare',
  'patient_care', 'hospitality', 'business_basics',
]);

/**
 * Display-name variants seen in the data → canonical city key.
 * Keys are lower-case; the engine also keeps only the last comma-separated
 * part, so "Tolichowki,hyderabad" resolves to "hyderabad".
 */
export const CITY_ALIASES = Object.freeze({
  ncr: 'delhi ncr', delhi: 'delhi ncr', 'new delhi': 'delhi ncr', noida: 'delhi ncr',
  gurgaon: 'delhi ncr', gurugram: 'delhi ncr', faridabad: 'delhi ncr',
  ghaziabad: 'delhi ncr', 'greater noida': 'delhi ncr',
  'mumbai metropolitan region': 'mumbai', thane: 'mumbai', 'navi mumbai': 'mumbai',
  bangalore: 'bengaluru', bengaluru: 'bengaluru',
  bhubaneshwar: 'bhubaneswar', bhubaneswar: 'bhubaneswar',
  vizag: 'visakhapatnam', mysore: 'mysuru', trivandrum: 'thiruvananthapuram',
  calicut: 'kozhikode', cochin: 'kochi', secunderabad: 'hyderabad',
  madras: 'chennai', poona: 'pune', baroda: 'vadodara',
});
