/**
 * Self-contained education and age helpers, copied from the original
 * Nirmaan One eligibilityEngine.js so the course-suggestion module has no
 * other dependencies.
 */

export const EDUCATION_LEVELS = Object.freeze([
  { value: 'no_formal_education', label: 'No Formal Education', rank: 0 },
  { value: 'primary', label: 'Primary (Up to Grade 5)', rank: 1 },
  { value: 'middle', label: 'Middle School (Grades 6–8)', rank: 2 },
  { value: 'grade_10', label: 'Secondary / Grade 10', rank: 3 },
  { value: 'grade_12', label: 'Higher Secondary / Grade 12', rank: 4 },
  { value: 'iti_diploma', label: 'ITI / Vocational Diploma', rank: 5 },
  { value: 'undergraduate', label: 'Undergraduate / Pursuing Degree', rank: 6 },
  { value: 'graduate', label: 'Graduate', rank: 7 },
  { value: 'postgraduate', label: 'Postgraduate & Above', rank: 8 },
]);

const EDUCATION_SYNONYMS = {
  no_formal_education: ['no formal education', 'none', 'illiterate', 'uneducated'],
  primary: ['primary', 'grade 5', '5th', 'class 5'],
  middle: ['middle', 'middle school', 'grade 8', '8th', 'class 8'],
  grade_10: ['grade 10', '10th', 'ssc', 'matric', 'matriculation', 'secondary', 'class 10'],
  grade_12: ['grade 12', '12th', 'hsc', 'intermediate', 'higher secondary', 'plus two', '10+2', 'class 12'],
  iti_diploma: ['iti', 'diploma', 'iti / vocational diploma', 'vocational', 'polytechnic'],
  undergraduate: ['undergraduate', 'pursuing degree', 'ug', 'college'],
  graduate: ['graduate', 'bachelor', 'bachelors', 'b.tech', 'b.sc', 'b.a', 'b.com', 'degree'],
  postgraduate: ['postgraduate', 'post graduate', 'pg', 'master', 'masters', 'm.tech', 'mba', 'm.sc', 'phd'],
};

const EDUCATION_BY_VALUE = new Map(EDUCATION_LEVELS.map((item) => [item.value, item]));

export function normalizeEducationLevel(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const slug = lower.replace(/[\s-]+/g, '_');

  if (EDUCATION_BY_VALUE.has(slug)) {
    return EDUCATION_BY_VALUE.get(slug);
  }

  for (const [canonicalValue, aliases] of Object.entries(EDUCATION_SYNONYMS)) {
    if (aliases.some((alias) => lower === alias || lower.includes(alias))) {
      return EDUCATION_BY_VALUE.get(canonicalValue);
    }
  }

  return { value: slug, label: trimmed, rank: null };
}

export function computeAgeYears(dateOfBirth, referenceDate = new Date()) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const m = referenceDate.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && referenceDate.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}
