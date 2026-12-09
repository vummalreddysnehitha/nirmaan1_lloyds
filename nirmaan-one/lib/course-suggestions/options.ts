// Client-safe values for forms and labels (no database access).
import { EDUCATION_LEVELS } from "./education-levels.js";

export const EDUCATION_OPTIONS: { value: string; label: string }[] = EDUCATION_LEVELS.map(
  (level: { value: string; label: string }) => ({ value: level.value, label: level.label })
);

export function educationLabel(value: string | null) {
  return EDUCATION_OPTIONS.find((option) => option.value === value)?.label ?? null;
}
