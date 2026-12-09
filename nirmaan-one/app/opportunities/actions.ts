"use server";

import { requireStaff } from "@/lib/require-staff";
import { searchPeopleWithSuggestions, type PersonWithSuggestions } from "@/lib/course-suggestions";

export type SuggestionSearchResult = { error?: string; people: PersonWithSuggestions[] };

export async function searchSuggestions(query: string): Promise<SuggestionSearchResult> {
  await requireStaff();
  const q = typeof query === "string" ? query.trim() : "";
  if (q.length < 2 || q.length > 100) {
    return { error: "Type at least 2 characters of a name or beneficiary ID.", people: [] };
  }
  return { people: await searchPeopleWithSuggestions(q) };
}
