"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { searchSuggestions, type SuggestionSearchResult } from "./actions";
import SuggestionList from "./suggestion-list";

function WandIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 40 34 20" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M31.5 22 35.5 19" stroke="#fff" strokeOpacity=".55" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M26 6c.8 4.2 2.8 6.2 7 7-4.2.8-6.2 2.8-7 7-.8-4.2-2.8-6.2-7-7 4.2-.8 6.2-2.8 7-7Z" fill="currentColor" />
      <path d="M38 4c.4 2.1 1.4 3.1 3.5 3.5-2.1.4-3.1 1.4-3.5 3.5-.4-2.1-1.4-3.1-3.5-3.5C36.6 7.1 37.6 6.1 38 4Z" fill="currentColor" />
      <path d="M18 3.5c.3 1.6 1 2.3 2.6 2.6-1.6.3-2.3 1-2.6 2.6-.3-1.6-1-2.3-2.6-2.6 1.6-.3 2.3-1 2.6-2.6Z" fill="currentColor" />
      <path d="M12 15l3 5M17.5 16.5l1.8 3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M33 31c2 2.6 4.8 2.8 6.4 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function SuggestionWand() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SuggestionSearchResult | null>(null);
  const [pending, startTransition] = useTransition();
  const requestId = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panelId = useId();

  // Search as the user types (debounced); stale responses are ignored.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const current = ++requestId.current;
    const timer = setTimeout(() => {
      startTransition(async () => {
        try {
          const response = await searchSuggestions(q);
          if (current === requestId.current) setResult(response);
        } catch {
          if (current === requestId.current) setResult({ error: "Could not load suggestions. Please try again.", people: [] });
        }
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);

  function closeIfIdle() {
    const focused = root.current?.contains(document.activeElement);
    if (!query.trim() && !focused) setOpen(false);
  }

  return (
    <div
      ref={root}
      className={`wand ${open ? "is-open" : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={closeIfIdle}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          (root.current?.querySelector(".wand-button") as HTMLButtonElement | null)?.focus();
        }
      }}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node | null) && !query.trim()) setOpen(false);
      }}
    >
      {open && (
        <div id={panelId} className="wand-panel" role="dialog" aria-label="Suggest next courses">
          <p className="wand-title">What should they do next?</p>
          <p className="wand-hint">Search a person by Name or ID to see courses they qualify for, based on age, education, gender, STEM background, city and completed courses.</p>
          <label className="sr-only" htmlFor={`${panelId}-search`}>Search by Name or ID</label>
          <input
            ref={input}
            id={`${panelId}-search`}
            className="field"
            placeholder="Search by Name or ID"
            value={query}
            onChange={(event) => {
              const value = event.target.value;
              setQuery(value);
              if (value.trim().length < 2) {
                requestId.current += 1; // ignore any search still in flight
                setResult(null);
              }
            }}
            autoComplete="off"
          />
          <div className="wand-results" aria-live="polite" aria-busy={pending}>
            {pending && <p className="wand-hint">Finding suggestions…</p>}
            {!pending && result?.error && <p className="wand-hint">{result.error}</p>}
            {!pending && result && !result.error && result.people.length === 0 && (
              <p className="wand-hint">No people match “{query.trim()}”.</p>
            )}
            {result?.people.map((person) => (
              <section key={person.id} className="wand-person">
                <div className="wand-person-head">
                  <Link href={`/beneficiaries/${person.id}`} className="text-link font-semibold">{person.name}</Link>
                  <span className="muted text-xs">{person.public_id}</span>
                </div>
                <p className="muted text-xs">
                  {person.age !== null ? `Age ${person.age}` : "Age not recorded"} · {person.city ?? "City not recorded"}
                  {person.completed.length > 0 && ` · Completed: ${person.completed.join(", ")}`}
                </p>
                <SuggestionList result={person.result} compact />
              </section>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        className="wand-button"
        aria-label="Suggest next courses"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <WandIcon />
      </button>
    </div>
  );
}
