import type { Suggestion, SuggestionResult } from "@/lib/course-suggestions";

const statusBadge: Record<Suggestion["status"], { label: string; tone: string }> = {
  eligible: { label: "Eligible", tone: "badge-green" },
  conditional: { label: "Conditional", tone: "badge-amber" },
  eligible_at_18: { label: "Eligible from age 18", tone: "badge-violet" },
};

const missingLabels: Record<string, string> = {
  economicallyDisadvantaged: "financial need",
};

function titleCity(city: string) {
  return city === "delhi ncr" ? "Delhi NCR" : city.replace(/\b\w/g, (c) => c.toUpperCase());
}

function SuggestionItem({ suggestion, rank, compact }: { suggestion: Suggestion; rank: number; compact: boolean }) {
  const badge = statusBadge[suggestion.status];
  const centres = suggestion.localOfferings.slice(0, compact ? 2 : 3);
  return (
    <li className="suggestion">
      <div className="suggestion-head">
        <span className="suggestion-rank" aria-label={`Rank ${rank}`}>{rank}</span>
        <p className="suggestion-name">{suggestion.name}</p>
        <span className={`timeline-badge ${badge.tone}`}>{badge.label}</span>
      </div>
      {suggestion.reasons.length > 0 && (
        <p className="suggestion-meta">{suggestion.reasons.slice(0, compact ? 2 : 4).join(" · ")}</p>
      )}
      {suggestion.status === "conditional" && suggestion.missingInfo.length > 0 && (
        <p className="suggestion-missing">
          Record {suggestion.missingInfo.map((item) => missingLabels[item] ?? item).join(", ")} to confirm eligibility.
        </p>
      )}
      {suggestion.status !== "eligible_at_18" && suggestion.availableFromAge && (
        <p className="suggestion-missing">Can join from age {suggestion.availableFromAge}.</p>
      )}
      {suggestion.locationMatch === "local" ? (
        <p className="suggestion-meta">
          <strong>Near them:</strong>{" "}
          {centres.map((centre) => `${centre.location || centre.city} (${centre.courseCode})`).join(", ")}
          {suggestion.localOfferings.length > centres.length && ` + ${suggestion.localOfferings.length - centres.length} more`}
        </p>
      ) : suggestion.otherCities.length > 0 ? (
        <p className="suggestion-meta"><strong>Available in:</strong> {suggestion.otherCities.map(titleCity).join(", ")}</p>
      ) : null}
      {suggestion.criteriaSource === "assumed" && !compact && (
        <p className="suggestion-meta italic">Eligibility not published; rule to be confirmed by the program team.</p>
      )}
    </li>
  );
}

/** Ranked suggestions: the first `visible` are shown, the rest sit in a "Show more" dropdown. */
export default function SuggestionList({ result, compact = false, visible = 2 }: { result: SuggestionResult; compact?: boolean; visible?: number }) {
  if (result.suggestions.length === 0) {
    return <p className="suggestion-note">{result.note ?? "No suggested courses."}</p>;
  }
  const top = result.suggestions.slice(0, visible);
  const rest = result.suggestions.slice(visible);
  return (
    <>
      <ol className="suggestion-list">
        {top.map((suggestion, index) => (
          <SuggestionItem key={suggestion.courseId} suggestion={suggestion} rank={index + 1} compact={compact} />
        ))}
      </ol>
      {rest.length > 0 && (
        <details className="suggestion-more">
          <summary className="text-link text-sm">Show {rest.length} more</summary>
          <ol className="suggestion-list" start={visible + 1}>
            {rest.map((suggestion, index) => (
              <SuggestionItem key={suggestion.courseId} suggestion={suggestion} rank={visible + index + 1} compact={compact} />
            ))}
          </ol>
        </details>
      )}
    </>
  );
}
