import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { pool } from "@/lib/db";
import { getSkillingRecommendations, skillingEligibilityReason } from "@/lib/eligibility";
import { getCourseCatalog, getCourseCompleters } from "@/lib/course-suggestions";
import { requireStaff } from "@/lib/require-staff";
import AppHeader from "../components/app-header";
import SuggestionList from "./suggestion-list";
import SuggestionWand from "./suggestion-wand";

export default function OpportunitiesPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading opportunities...</main>}>
      <OpportunitiesContent />
    </Suspense>
  );
}

async function OpportunitiesContent() {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  await connection();
  const [opportunities, completers] = await Promise.all([
    getSkillingRecommendations(pool),
    getCourseCompleters(),
  ]);
  const catalog = getCourseCatalog();

  return (
    <>
    <AppHeader name={session.user.name} isAdmin={isAdmin} current="opportunities" />
    <main className="page-shell">
      <span className="eyebrow">WHAT COMES NEXT</span>
      <h1 className="page-title">Opportunities</h1>
      <p className="page-intro">
        People who completed a course or program, and the Nirmaan Skills courses they may qualify for next.
        Suggestions are rule-based; staff must review each one before referring someone.
      </p>

      <section className="mt-10" aria-labelledby="completers-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="completers-title" className="text-2xl font-bold tracking-tight">Course completers &amp; suggested next courses</h2>
          <span className="muted text-sm">{completers.length} {completers.length === 1 ? "person" : "people"}</span>
        </div>
        <p className="muted mt-2 max-w-3xl text-sm">
          Based on age, education level, gender, STEM background, city and completed courses. Courses with a centre in the
          person&apos;s city are listed first. Blank details make a course &ldquo;conditional&rdquo; rather than excluded.
        </p>
        {completers.length === 0 ? (
          <p className="panel panel-body muted mt-4">No completed enrollments yet. Mark an enrollment completed on a beneficiary&apos;s profile.</p>
        ) : (
          <ul className="completer-grid mt-4">
            {completers.map((person) => (
              <li key={person.id} className="panel panel-body">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`/beneficiaries/${person.id}`} className="text-link text-lg font-bold">{person.name}</Link>
                  <span className="muted text-sm">{person.public_id}</span>
                </div>
                <p className="muted mt-1 text-sm">
                  {person.age !== null ? `Age ${person.age}` : "Age not recorded"} · {person.city ?? "City not recorded"}
                </p>
                <p className="mt-3 text-sm"><strong>Completed:</strong> {person.completed.join(", ")}</p>
                <p className="mt-4 text-sm font-semibold">
                  Suggested next {person.result.totalEligible > 0 && <span className="muted font-normal">({person.result.totalEligible} {person.result.totalEligible === 1 ? "course" : "courses"} qualify)</span>}
                </p>
                <SuggestionList result={person.result} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12" aria-labelledby="skilling-title">
        <h2 id="skilling-title" className="text-2xl font-bold tracking-tight">Skill Development referrals</h2>
        <p className="muted mt-2 text-sm">
          Beneficiaries who currently match the example Skill Development rule. Referral status shows an active referral
          if one exists, otherwise the most recently created referral.
        </p>
        <p className="mt-4 font-medium">
          {opportunities.length} {opportunities.length === 1 ? "opportunity" : "opportunities"}
        </p>
        {opportunities.length === 0 ? (
          <p className="mt-4 text-gray-600">No beneficiaries currently match this rule.</p>
        ) : (
          <ul className="card-grid mt-4">
            {opportunities.map((opportunity) => (
              <li key={`${opportunity.beneficiary_id}-${opportunity.program_id}`} className="panel panel-body">
                {opportunity.area_name && <span className="pill">{opportunity.area_name}</span>}
                <Link href={`/beneficiaries/${opportunity.beneficiary_id}`} className="text-link mt-3 block text-lg">
                  {opportunity.beneficiary_name}
                </Link>
                <p className="mt-1">Program: {opportunity.program_name}</p>
                <p className="mt-1 text-sm text-gray-600">Why: {skillingEligibilityReason}</p>
                <p className="mt-2">Referral: {opportunity.referral_status ?? "Not created"}</p>
                <Link href={`/beneficiaries/${opportunity.beneficiary_id}`} className="text-link mt-4 inline-block text-sm">
                  View profile and manage referral →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12" aria-labelledby="catalog-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="catalog-title" className="text-2xl font-bold tracking-tight">Nirmaan Skills course catalog</h2>
          <span className="muted text-sm">{catalog.length} courses · {catalog.reduce((sum, course) => sum + course.centres, 0)} centre listings</span>
        </div>
        <p className="muted mt-2 max-w-3xl text-sm">
          Eligibility rules used for suggestions, taken from nirmaanskills.org (snapshot, December 2026). These courses are
          also listed on the Programs page, where staff can enrol people.
        </p>
        <div className="panel mt-4 overflow-x-auto">
          <table className="catalog-table">
            <thead>
              <tr><th scope="col">Course</th><th scope="col">Age</th><th scope="col">Minimum education</th><th scope="col">Other requirements</th><th scope="col">Centres</th></tr>
            </thead>
            <tbody>
              {catalog.map((course) => (
                <tr key={course.id}>
                  <th scope="row">
                    <span className="font-semibold">{course.name}</span>
                    <span className="muted block text-xs">{course.category}{course.assumed && " · rule to be confirmed"}</span>
                  </th>
                  <td>{course.ages}</td>
                  <td>{course.minEducation}</td>
                  <td>{course.restrictions.length ? course.restrictions.join("; ") : "—"}</td>
                  <td>{course.centres} in {course.cities} {course.cities === 1 ? "city" : "cities"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <SuggestionWand />
    </main>
    </>
  );
}
