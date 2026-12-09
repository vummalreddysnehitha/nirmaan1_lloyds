import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { pool } from "../../lib/db";
import { getSkillingRecommendations } from "../../lib/eligibility";
import { requireStaff } from "../../lib/require-staff";
import AppHeader from "../components/app-header";
import BeneficiaryDetails from "../components/beneficiary-details";
import { getBeneficiaryCities, listBeneficiaries } from "../../lib/beneficiaries";

type Props = { searchParams: Promise<{ q?: string; city?: string }> };

export default function BeneficiariesPage(props: Props) {
  return (
    <Suspense fallback={<main className="page-shell">Loading beneficiaries...</main>}>
      <BeneficiariesContent {...props} />
    </Suspense>
  );
}

async function BeneficiariesContent({ searchParams }: Props) {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  await connection();
  const search = await searchParams;
  const q = typeof search.q === "string" ? search.q.trim() : "";
  const city = typeof search.city === "string" ? search.city.trim() : "";
  const [beneficiaries, cities, recommendations] = await Promise.all([
    listBeneficiaries(q, city),
    getBeneficiaryCities(),
    getSkillingRecommendations(pool),
  ]);
  const recommendedIds = new Set(recommendations.map((item) => item.beneficiary_id));
  const exportParams = new URLSearchParams({ q, city });

  return (
    <>
      <AppHeader name={session.user.name} isAdmin={isAdmin} current="beneficiaries" />
      <main className="page-shell">
        <span className="eyebrow">PEOPLE &amp; COMMUNITIES</span>
        <h1 className="page-title">Beneficiaries</h1>
        <p className="page-intro">A connected view of the people and organizations supported across our programs.</p>
        <Link href={`/beneficiaries/export?${exportParams}`} className="button button-outline mt-5">Download CSV</Link>
        <form className="mt-8 flex max-w-xl flex-wrap gap-2" action="/beneficiaries">
          <label htmlFor="search" className="sr-only">Search beneficiaries by name or ID</label>
          <input id="search" name="q" defaultValue={q} placeholder="Search by Name or ID" className="field flex-1" />
          <label htmlFor="city" className="sr-only">Filter by city</label>
          <select id="city" name="city" defaultValue={city} className="field flex-1">
            <option value="">All cities</option>
            {city && !cities.includes(city) && <option value={city}>{city}</option>}
            {cities.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <button className="button button-primary">Search</button>
          {(q || city) && <Link className="button button-outline" href="/beneficiaries">Clear</Link>}
        </form>
        <p className="muted mt-6 mb-4 text-sm">{beneficiaries.length} {beneficiaries.length === 1 ? "record" : "records"}</p>
        {beneficiaries.length === 0 ? (
          <div className="panel panel-body muted">No beneficiaries found.</div>
        ) : (
          <ul className="beneficiary-grid">
            {beneficiaries.map((beneficiary) => (
              <li key={beneficiary.id} className="panel beneficiary-card">
                <span className="pill">{beneficiary.beneficiary_kind === "person" ? "Person" : beneficiary.organization_type ?? "Organization"}</span>
                <h2 className="mt-3 text-base font-bold leading-snug"><Link href={`/beneficiaries/${beneficiary.id}`} className="text-link">{beneficiary.name}</Link></h2>
                <BeneficiaryDetails beneficiary={beneficiary} fields="summary" />
                <details className="card-more">
                  <summary aria-label={`More details for ${beneficiary.name}`}>
                    <span className="card-more-icon" aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 5 5 5-5" /></svg>
                    </span>
                  </summary>
                  <BeneficiaryDetails beneficiary={beneficiary} fields="more" />
                  {recommendedIds.has(beneficiary.id) && <p className="mt-4 text-sm text-green-800">Potential next step: Skill Development</p>}
                  <Link href={`/beneficiaries/${beneficiary.id}`} className="text-link mt-4 inline-block text-sm">View journey →</Link>
                </details>
              </li>
            ))}
          </ul>
        )}
        <Link href="/beneficiaries/new" className="fab">
          <span className="fab-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
          <span className="fab-label">Add beneficiary</span>
        </Link>
      </main>
    </>
  );
}
