/**
 * NIRMAAN ONE — Course Suggestion Engine
 *
 * Deterministic, rule-based "what should this person do next?" engine.
 * Given a person's age, education, gender, STEM background, city and prior
 * courses/skills, it returns the courses they are eligible for, ranked, with
 * the nearest centres first. Rules live in ./ruleset.js.
 *
 * Principles (same as the original Nirmaan One eligibility engine):
 *  - Missing data is NEVER treated as failure; it yields 'conditional'.
 *  - Only explicit mismatches (too old, education too low, wrong gender, ...)
 *    make a course ineligible.
 *  - Under-18 people are evaluated "as of 18" and marked 'eligible_at_18'.
 *  - Gender only ever *restricts* where the published course is restricted
 *    (e.g. WAISE); elsewhere it is a ranking preference, never an exclusion.
 */

import {
  COURSES,
  COURSES_BY_ID,
  LIFE_STAGES,
  EDUCATION_TIERS,
  CITY_ALIASES,
} from './ruleset.js';
import offerings from './offerings.json';
import { normalizeEducationLevel, computeAgeYears } from './education-levels.js';

const MIN_COURSE_AGE = 18;

// Ranking weights (kept together so they are easy to tune).
const WEIGHTS = Object.freeze({
  progressionPerSkill: 18,
  progressionCap: 36,
  entryForNewcomer: 12,
  afterAnyCompletion: 20,
  segmentBoost: 8,
  segmentBoostCap: 16,
  conditionalPenalty: 6,
});

// ---------------------------------------------------------------------------
// Normalisation helpers
// ---------------------------------------------------------------------------
export function normalizeCity(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const parts = raw.toLowerCase().split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const last = parts[parts.length - 1].replace(/\s+/g, ' ');
  return CITY_ALIASES[last] || last;
}

/** Maps a free-text course/program name ("Employabilty Skills") to a course id. */
export function resolveCourseId(name) {
  if (!name || typeof name !== 'string') return null;
  if (COURSES_BY_ID[name]) return name;
  const match = COURSES.find((course) => course.match.test(name));
  return match ? match.id : null;
}

function resolveAge(person) {
  if (typeof person.age === 'number' && person.age >= 0) return person.age;
  return computeAgeYears(person.dateOfBirth);
}

// ---------------------------------------------------------------------------
// Segmentation
// ---------------------------------------------------------------------------
export function classifyPerson(person = {}) {
  const age = resolveAge(person);
  const education = normalizeEducationLevel(person.educationLevel);
  const gender = typeof person.gender === 'string' ? person.gender.toLowerCase() : null;

  const lifeStage =
    age === null
      ? null
      : LIFE_STAGES.find((s) => age >= s.minAge && age <= s.maxAge)?.id ?? null;

  const educationTier = education
    ? EDUCATION_TIERS.find((t) => t.levels.includes(education.value))?.id ?? null
    : null;

  const completed = new Set(
    (person.completedCourses || []).map(resolveCourseId).filter(Boolean)
  );

  const segments = [];
  if (lifeStage) segments.push(lifeStage);
  if (educationTier) segments.push(educationTier);
  if (gender === 'female') segments.push('woman');
  if (person.isStem === true) segments.push('stem');
  if (person.economicallyDisadvantaged === true) segments.push('economically_disadvantaged');
  if (completed.size > 0) segments.push('course_completer');

  return { age, education, gender, lifeStage, educationTier, completed, segments };
}

/** Skill tags = tags taught by completed courses + self-declared skills. */
function collectSkills(profile, person) {
  const skills = new Set((person.skills || []).map((s) => String(s).toLowerCase()));
  profile.completed.forEach((id) => {
    (COURSES_BY_ID[id]?.teaches || []).forEach((tag) => skills.add(tag));
  });
  return skills;
}

// ---------------------------------------------------------------------------
// Location
// ---------------------------------------------------------------------------
function offeringsForCourse(courseId, profile) {
  return offerings.filter((o) => {
    if (o.courseId !== courseId) return false;
    if (o.femaleOnly && profile.gender !== 'female') return false;
    return true;
  });
}

function offeringMatchesCity(offering, cityKey) {
  if (normalizeCity(offering.city) === cityKey) return true;
  return normalizeCity(offering.location) === cityKey;
}

function summariseLocation(courseId, profile, cityKey) {
  const all = offeringsForCourse(courseId, profile);
  if (!cityKey) {
    return { locationMatch: 'unspecified', localOfferings: [], otherCities: [] };
  }
  const local = all.filter((o) => offeringMatchesCity(o, cityKey));
  if (local.length > 0) {
    return {
      locationMatch: 'local',
      localOfferings: local.map(toPublicOffering),
      otherCities: [],
    };
  }
  const counts = new Map();
  all.forEach((o) => {
    const key = normalizeCity(o.city);
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  });
  const otherCities = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([city]) => city);
  return { locationMatch: 'none', localOfferings: [], otherCities };
}

function toPublicOffering(o) {
  return {
    courseCode: o.courseCode,
    courseName: o.courseName,
    city: o.city,
    location: o.location,
    centerCode: o.centerCode,
    eligibilityText: o.eligibilityText,
  };
}

// ---------------------------------------------------------------------------
// Per-course evaluation
// ---------------------------------------------------------------------------
function evaluateCourse(course, profile, person, skills) {
  const failures = [];
  const missing = [];
  const reasons = [];
  const underage = profile.age !== null && profile.age < MIN_COURSE_AGE;
  const evalAge = underage ? MIN_COURSE_AGE : profile.age;

  // Age
  if (evalAge === null) {
    missing.push('age');
  } else if (evalAge > course.maxAge) {
    failures.push(`Above the maximum age of ${course.maxAge}`);
  } else if (evalAge < course.minAge) {
    failures.push(`Below the minimum age of ${course.minAge}`);
  } else {
    reasons.push(`Age ${course.minAge}–${course.maxAge} matches`);
  }

  // Education
  if (course.minEducation) {
    const required = normalizeEducationLevel(course.minEducation);
    if (!profile.education || profile.education.rank === null) {
      missing.push('education level');
    } else if (profile.education.rank < required.rank) {
      failures.push(`Needs at least ${required.label}`);
    } else {
      reasons.push(`Education meets the ${required.label} requirement`);
    }
  }

  // Gender (only where the published course is restricted)
  if (course.gender) {
    if (!profile.gender) missing.push('gender');
    else if (profile.gender !== course.gender) failures.push(`Offered only to ${course.gender} participants`);
  }

  // STEM background
  if (course.requiresStem) {
    if (person.isStem === undefined || person.isStem === null) missing.push('STEM background');
    else if (person.isStem === false) failures.push('Requires a STEM background');
    else reasons.push('STEM background matches');
  }

  // Special flags (e.g. financial need)
  (course.requiresFlags || []).forEach((flag) => {
    if (person[flag] === undefined || person[flag] === null) missing.push(flag);
    else if (person[flag] === false) failures.push(`Requires: ${flag}`);
  });

  // Progression
  const matchedSkills = (course.buildsOn || []).filter((tag) => skills.has(tag));
  if (course.requiresPrior && matchedSkills.length === 0) {
    failures.push(`Needs prior skill in: ${course.buildsOn.map((t) => t.replace(/_/g, ' ')).join(', ')}`);
  }
  if (matchedSkills.length > 0) {
    reasons.push(`Builds on your ${matchedSkills.map((t) => t.replace(/_/g, ' ')).join(', ')} skills`);
  }

  if (failures.length > 0) {
    return { status: 'ineligible', failures, missing, reasons, score: 0 };
  }

  // Score
  let score = 10;
  score += Math.min(matchedSkills.length * WEIGHTS.progressionPerSkill, WEIGHTS.progressionCap);
  if (course.entry && profile.completed.size === 0 && skills.size === 0) {
    score += WEIGHTS.entryForNewcomer;
    reasons.push('A good first course');
  }
  if (course.afterAnyCompletion && profile.completed.size > 0) {
    score += WEIGHTS.afterAnyCompletion;
    reasons.push('Placement step after completing a course');
  }
  const boosts = (course.boostSegments || []).filter((s) => profile.segments.includes(s));
  if (boosts.length > 0) {
    score += Math.min(boosts.length * WEIGHTS.segmentBoost, WEIGHTS.segmentBoostCap);
  }
  if (missing.length > 0) score -= WEIGHTS.conditionalPenalty;

  let status = 'eligible';
  if (missing.length > 0) status = 'conditional';
  else if (underage) status = 'eligible_at_18';

  return {
    status, failures, missing, reasons, score, boostedBy: boosts,
    availableFromAge: underage ? MIN_COURSE_AGE : null,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
/**
 * @param {Object} person
 * @param {number} [person.age] / {string} [person.dateOfBirth]
 * @param {string} [person.educationLevel]  e.g. 'grade_12', 'graduate', '10th'
 * @param {string} [person.gender]          'female' | 'male' | ...
 * @param {boolean} [person.isStem]
 * @param {boolean} [person.economicallyDisadvantaged]
 * @param {string} [person.city]            e.g. 'Hyderabad'
 * @param {string[]} [person.completedCourses]  course names or ids
 * @param {string[]} [person.skills]            self-declared skill tags
 * @param {Object} [options]
 * @param {number} [options.limit]
 * @param {boolean} [options.includeIneligible]
 */
export function suggestCourses(person = {}, options = {}) {
  const { limit = 10, includeIneligible = false } = options;
  const profile = classifyPerson(person);
  const skills = collectSkills(profile, person);
  const cityKey = normalizeCity(person.city);

  const suggestions = [];
  const notEligible = [];

  COURSES.forEach((course) => {
    if (profile.completed.has(course.id)) return;

    const result = evaluateCourse(course, profile, person, skills);
    if (result.status === 'ineligible') {
      if (includeIneligible) {
        notEligible.push({ courseId: course.id, name: course.name, reasons: result.failures });
      }
      return;
    }

    const location = summariseLocation(course.id, profile, cityKey);
    suggestions.push({
      courseId: course.id,
      name: course.name,
      category: course.category,
      status: result.status,
      score: result.score,
      reasons: result.reasons,
      missingInfo: result.missing,
      availableFromAge: result.availableFromAge,
      criteriaSource: course.criteriaSource,
      ...location,
    });
  });

  // Local centres first (when a city is given), then by score, then name.
  const localRank = (s) => (s.locationMatch === 'local' ? 0 : 1);
  suggestions.sort(
    (a, b) =>
      localRank(a) - localRank(b) ||
      b.score - a.score ||
      a.name.localeCompare(b.name)
  );

  return {
    profile: {
      age: profile.age,
      lifeStage: profile.lifeStage,
      educationTier: profile.educationTier,
      segments: profile.segments,
      city: cityKey,
      completedCourses: [...profile.completed],
      skills: [...skills],
    },
    suggestions: suggestions.slice(0, limit),
    totalEligible: suggestions.length,
    ...(suggestions.length === 0
      ? { note: 'No published Nirmaan course currently accepts this age and education combination. Refer to a coordinator for counselling.' }
      : {}),
    ...(includeIneligible ? { notEligible } : {}),
  };
}

/**
 * Builds a `person` from a Nirmaan `beneficiaries` row.
 * `extra.completedCourses` should list names of completed enrollments' programs.
 * Optional beneficiary.metadata keys: is_stem, economically_disadvantaged, skills.
 */
export function personFromBeneficiary(beneficiary = {}, extra = {}) {
  const meta = beneficiary.metadata || {};
  return {
    dateOfBirth: beneficiary.date_of_birth,
    gender: beneficiary.gender,
    educationLevel: beneficiary.education_level,
    city: beneficiary.location_city,
    isStem: typeof meta.is_stem === 'boolean' ? meta.is_stem : undefined,
    economicallyDisadvantaged:
      typeof meta.economically_disadvantaged === 'boolean'
        ? meta.economically_disadvantaged
        : undefined,
    skills: Array.isArray(meta.skills) ? meta.skills : [],
    completedCourses: extra.completedCourses || [],
  };
}
