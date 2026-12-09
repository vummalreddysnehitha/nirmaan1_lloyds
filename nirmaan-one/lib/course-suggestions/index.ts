// Connects the rule-based course-suggestion engine (engine.js, ruleset.js) to this app's data.
// The engine's rules and logic are used unchanged; this file only maps database rows to its input.
import { pool } from "../db";
import { suggestCourses, resolveCourseId } from "./engine.js";
import { COURSES } from "./ruleset.js";
import { EDUCATION_OPTIONS, educationLabel } from "./options";
import offerings from "./offerings.json";

export type SuggestionStatus = "eligible" | "eligible_at_18" | "conditional";

export type Offering = {
  courseCode: string;
  courseName: string;
  city: string;
  location: string;
  centerCode: string;
  eligibilityText: string;
};

export type Suggestion = {
  courseId: string;
  name: string;
  category: string;
  status: SuggestionStatus;
  score: number;
  reasons: string[];
  missingInfo: string[];
  availableFromAge: number | null;
  criteriaSource: "data" | "assumed";
  locationMatch: "local" | "none" | "unspecified";
  localOfferings: Offering[];
  otherCities: string[];
};

export type SuggestionResult = {
  suggestions: Suggestion[];
  totalEligible: number;
  note?: string;
};

export type PersonWithSuggestions = {
  id: string;
  public_id: string;
  name: string;
  age: number | null;
  city: string | null;
  completed: string[];
  result: SuggestionResult;
};

type Row = {
  id: string;
  public_id: string;
  name: string;
  date_of_birth: string | null;
  city: string | null;
  gender: string | null;
  education_level: string | null;
  is_stem: boolean | null;
  completed: string[];
};

export { EDUCATION_OPTIONS, educationLabel };

type Course = {
  id: string;
  name: string;
  category: string;
  minAge: number;
  maxAge: number;
  minEducation: string | null;
  gender?: string;
  requiresStem?: boolean;
  requiresFlags?: string[];
  requiresPrior?: boolean;
  buildsOn: string[];
  criteriaSource: "data" | "assumed";
  notes?: string;
};

const courses = COURSES as unknown as Course[];
const courseIdByName = new Map(courses.map((course) => [course.name.trim().toLowerCase(), course.id]));

/** Program name from this database → course id. Exact course names first, then the ruleset's name matchers. */
export function courseIdForProgram(programName: string): string | null {
  return courseIdByName.get(programName.trim().toLowerCase()) ?? resolveCourseId(programName);
}

/** The engine's `person` input. Missing values stay undefined, which the engine treats as unknown. */
function personFromRow(row: Row) {
  return {
    dateOfBirth: row.date_of_birth ?? undefined,
    gender: row.gender ?? undefined,
    educationLevel: row.education_level ?? undefined,
    isStem: typeof row.is_stem === "boolean" ? row.is_stem : undefined,
    city: row.city ?? undefined,
    completedCourses: row.completed.map(courseIdForProgram).filter((id): id is string => Boolean(id)),
  };
}

function ageFrom(dateOfBirth: string | null) {
  if (!dateOfBirth) return null;
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age >= 0 ? age : null;
}

// Display ranking: confirmed eligibility first, then eligible from 18, then conditional.
// Within each group the engine's own order is kept (local centres first, then score).
const statusRank: Record<SuggestionStatus, number> = { eligible: 0, eligible_at_18: 1, conditional: 2 };

function withSuggestions(row: Row, limit = courses.length): PersonWithSuggestions {
  // Ask for every course so the grouping is applied before the limit, not after.
  const result = suggestCourses(personFromRow(row), { limit: courses.length }) as SuggestionResult;
  const ranked = [...result.suggestions].sort((a, b) => statusRank[a.status] - statusRank[b.status]).slice(0, limit);
  return {
    id: row.id,
    public_id: row.public_id,
    name: row.name,
    age: ageFrom(row.date_of_birth),
    city: row.city,
    completed: row.completed,
    result: { suggestions: ranked, totalEligible: result.totalEligible, note: result.note },
  };
}

const personColumns = `b.id, b.public_id, b.name, to_char(b.date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
  b.city, b.gender, b.education_level, b.is_stem,
  ARRAY(SELECT DISTINCT p.name FROM enrollment e JOIN program p ON p.id = e.program_id
        WHERE e.beneficiary_id = b.id AND lower(trim(e.status)) = 'completed' ORDER BY p.name) AS completed`;

/** People with at least one completed enrollment, with their suggested next courses. */
export async function getCourseCompleters(limit?: number) {
  const result = await pool.query<Row>(
    `SELECT ${personColumns} FROM beneficiary b
     WHERE b.beneficiary_kind = 'person'
       AND EXISTS (SELECT 1 FROM enrollment e WHERE e.beneficiary_id = b.id AND lower(trim(e.status)) = 'completed')
     ORDER BY b.name, b.id`
  );
  return result.rows.map((row) => withSuggestions(row, limit));
}

/** People whose name or beneficiary ID contains the query, with their suggested next courses. */
export async function searchPeopleWithSuggestions(query: string, limit?: number) {
  const result = await pool.query<Row>(
    `SELECT ${personColumns} FROM beneficiary b
     WHERE b.beneficiary_kind = 'person'
       AND (position(lower($1) in lower(b.name)) > 0 OR position(lower($1) in lower(b.public_id)) > 0)
     ORDER BY (lower(b.public_id) = lower($1)) DESC, b.name, b.id
     LIMIT 5`,
    [query]
  );
  return result.rows.map((row) => withSuggestions(row, limit));
}

const educationRank = new Map(EDUCATION_OPTIONS.map((option, index) => [option.value, index]));

/** The course catalog with each rule summarised for display. */
export function getCourseCatalog() {
  const all = offerings as { courseId: string; city: string }[];
  return courses.map((course) => {
    const courseOfferings = all.filter((offering) => offering.courseId === course.id);
    const restrictions = [
      course.gender === "female" ? "Women only" : null,
      course.requiresStem ? "STEM background" : null,
      (course.requiresFlags ?? []).includes("economicallyDisadvantaged") ? "Financial need" : null,
      course.requiresPrior ? `Needs prior skill: ${course.buildsOn.map((tag) => tag.replace(/_/g, " ")).join(", ")}` : null,
    ].filter((item): item is string => Boolean(item));
    return {
      id: course.id,
      name: course.name,
      category: course.category,
      ages: `${course.minAge}–${course.maxAge}`,
      minEducation: course.minEducation ? educationLabel(course.minEducation) : "No minimum",
      minEducationRank: course.minEducation ? educationRank.get(course.minEducation) ?? 0 : -1,
      restrictions,
      centres: courseOfferings.length,
      cities: new Set(courseOfferings.map((offering) => offering.city.trim().toLowerCase())).size,
      assumed: course.criteriaSource === "assumed",
      notes: course.notes ?? null,
    };
  });
}
