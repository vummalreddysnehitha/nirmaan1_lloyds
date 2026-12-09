import Link from "next/link";
import { Suspense } from "react";
import AppHeader from "../components/app-header";
import { pool } from "@/lib/db";
import { formatMoney } from "@/lib/funding";
import { isValidId } from "@/lib/ids";
import { requireStaff } from "@/lib/require-staff";
import { ColumnChart, DonutChart, LineDotChart } from "./charts";

type Props = { searchParams: Promise<{ program?: string; city?: string }> };
type Summary = { beneficiaries: string; learning: string; placements: string; donors: string; spent: string };
type Program = { id: string; name: string };
type Bar = { label: string; count: string; amount: string };

export default function Dashboard(props: Props) {
  return <Suspense fallback={<main className="page-shell">Loading dashboard...</main>}><DashboardContent {...props} /></Suspense>;
}

async function DashboardContent({ searchParams }: Props) {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  const search = await searchParams;
  const program = typeof search.program === "string" ? search.program.trim() : "";
  const city = typeof search.city === "string" ? search.city.trim() : "";
  if ((program && !isValidId(program)) || city.length > 100) {
    return <><AppHeader name={session.user.name} isAdmin={isAdmin} current="dashboard" /><main className="page-shell"><p role="alert">Invalid dashboard filter.</p><Link className="text-link" href="/dashboard">Clear filters</Link></main></>;
  }
  const params = [program || null, city];
  const [summary, programs, cities, programBars, donorAmounts, cityBars] = await Promise.all([
    pool.query<Summary>(`
      SELECT
        (SELECT count(*)::text FROM beneficiary b WHERE ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))
          AND ($1::bigint IS NULL OR EXISTS (SELECT 1 FROM enrollment e WHERE e.beneficiary_id = b.id AND e.program_id = $1 AND e.start_date <= CURRENT_DATE))) AS beneficiaries,
        (SELECT count(DISTINCT b.id)::text FROM beneficiary b JOIN enrollment e ON e.beneficiary_id = b.id JOIN program p ON p.id = e.program_id
          WHERE b.beneficiary_kind = 'person' AND lower(trim(e.status)) = 'active'
            AND e.start_date <= CURRENT_DATE AND (e.exit_date IS NULL OR e.exit_date >= CURRENT_DATE)
            AND p.name IN ('School Adoption', 'Skill Development')
            AND ($1::bigint IS NULL OR p.id = $1) AND ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))) AS learning,
        (SELECT count(DISTINCT b.id)::text FROM placement_outcome po JOIN enrollment e ON e.id = po.enrollment_id JOIN beneficiary b ON b.id = e.beneficiary_id
          WHERE b.beneficiary_kind = 'person' AND po.placement_date <= CURRENT_DATE AND ($1::bigint IS NULL OR e.program_id = $1)
            AND ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))) AS placements,
        (SELECT count(DISTINCT donor_id)::text FROM donation WHERE donated_on <= CURRENT_DATE) AS donors,
        (SELECT COALESCE(sum(s.amount), 0)::text FROM program_spending s JOIN enrollment e ON e.id = s.enrollment_id JOIN beneficiary b ON b.id = e.beneficiary_id
          WHERE s.spent_on <= CURRENT_DATE AND ($1::bigint IS NULL OR e.program_id = $1) AND ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))) AS spent
    `, params),
    pool.query<Program>("SELECT id, name FROM program ORDER BY name, id"),
    pool.query<{ city: string }>("SELECT DISTINCT trim(city) AS city FROM beneficiary WHERE city IS NOT NULL AND trim(city) <> '' ORDER BY city"),
    pool.query<Bar>(`
      SELECT p.name || ' (#' || p.id::text || ')' AS label,
        (SELECT count(DISTINCT b.id)::text FROM enrollment e JOIN beneficiary b ON b.id = e.beneficiary_id
         WHERE e.program_id = p.id AND e.start_date <= CURRENT_DATE AND ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))) AS count,
        (SELECT COALESCE(sum(s.amount), 0)::text FROM program_spending s JOIN enrollment e ON e.id = s.enrollment_id JOIN beneficiary b ON b.id = e.beneficiary_id
         WHERE e.program_id = p.id AND s.spent_on <= CURRENT_DATE AND ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))) AS amount
      FROM program p WHERE ($1::bigint IS NULL OR p.id = $1) ORDER BY p.name, p.id
    `, params),
    pool.query<{ label: string; amount: string }>(`
      SELECT d.name || ' (#' || d.id::text || ')' AS label, sum(n.amount)::text AS amount
      FROM donor d JOIN donation n ON n.donor_id = d.id
      WHERE n.donated_on <= CURRENT_DATE GROUP BY d.id ORDER BY sum(n.amount) DESC, d.id
    `),
    pool.query<Bar>(`
      SELECT COALESCE(NULLIF(trim(b.city), ''), 'City not recorded') AS label, count(*)::text AS count, '0' AS amount
      FROM beneficiary b WHERE ($2 = '' OR lower(trim(b.city)) = lower(trim($2)))
        AND ($1::bigint IS NULL OR EXISTS (SELECT 1 FROM enrollment e WHERE e.beneficiary_id = b.id AND e.program_id = $1 AND e.start_date <= CURRENT_DATE))
      GROUP BY COALESCE(NULLIF(trim(b.city), ''), 'City not recorded') ORDER BY count(*) DESC, label
    `, params),
  ]);
  const stats = summary.rows[0];
  const selectedProgram = programs.rows.find((p) => p.id === program);
  const invalidProgram = !!program && !selectedProgram;
  return (
    <>
      <AppHeader name={session.user.name} isAdmin={isAdmin} current="dashboard" />
      <main className="page-shell">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">A CLEARER PICTURE OF IMPACT</span>
            <h1 className="page-title">Impact dashboard</h1>
            <p className="page-intro">Explore beneficiary journeys, placements and how pooled funds are used.</p>
          </div>
          <span className="pill">Live recorded data</span>
        </div>
        <form action="/dashboard" className="panel panel-body mt-8 flex flex-wrap items-end gap-3">
          <label className="block min-w-48 flex-1 text-sm font-semibold">Program
            <select name="program" defaultValue={program} className="field mt-2">
              <option value="">All programs</option>
              {invalidProgram && <option value={program}>Unknown program</option>}
              {programs.rows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="block min-w-48 flex-1 text-sm font-semibold">City
            <select name="city" defaultValue={city} className="field mt-2">
              <option value="">All cities</option>
              {city && !cities.rows.some((c) => c.city === city) && <option value={city}>{city}</option>}
              {cities.rows.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
            </select>
          </label>
          <button className="button button-primary">Apply filters</button>
          {(program || city) && <Link className="button button-outline" href="/dashboard">Clear</Link>}
        </form>
        {invalidProgram && <p role="status" className="mt-4 text-sm">The selected program does not exist.</p>}

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <section className="panel panel-body">
            <span className="eyebrow">JOURNEYS</span><h2 className="mt-2 text-xl font-bold">Beneficiary outcomes</h2>
            <p className="muted mt-2 text-sm">Distinct records in each measure. These groups can overlap and are not parts of a whole.</p>
            <ColumnChart items={[
              { label: "Beneficiaries to date", value: stats.beneficiaries },
              { label: "Currently learning (people)", value: stats.learning },
              { label: "Recorded placements (people)", value: stats.placements },
            ]} />
          </section>
          <section className="panel panel-body">
            <span className="eyebrow">COMMUNITY SUPPORT</span><h2 className="mt-2 text-xl font-bold">Donors contributing</h2>
            <p className="muted mt-2 text-sm">Share of donations by donor, organization-wide and unaffected by filters. Donations are pooled, not assigned to programs.</p>
            <DonutChart money centerLabel={stats.donors} items={donorAmounts.rows.map((item) => ({ label: item.label, value: item.amount }))} />
            <Link href="/funding" className="text-link mt-6 inline-block text-sm">View donor details →</Link>
          </section>
          <section className="panel panel-body lg:col-span-2">
            <span className="eyebrow">PROGRAM REACH</span><h2 className="mt-2 text-xl font-bold">Beneficiaries by program</h2>
            <p className="muted mt-2 text-sm">Distinct beneficiaries with an enrollment in each program. People in multiple programs are counted in each program. Hover over a point to see the program.</p>
            <LineDotChart title="Beneficiaries by program" items={programBars.rows.map((item) => ({ label: item.label, value: item.count }))} />
          </section>
          <section className="panel panel-body lg:col-span-2">
            <span className="eyebrow">INVESTMENT</span><h2 className="mt-2 text-xl font-bold">Spending by program</h2>
            <p className="muted mt-2 text-sm">Actual recorded spending, not donations or budget allocations. Total for selection: {formatMoney(stats.spent)}.</p>
            <LineDotChart title="Spending by program" money items={programBars.rows.map((item) => ({ label: item.label, value: item.amount }))} />
          </section>
          <section className="panel panel-body lg:col-span-2">
            <span className="eyebrow">LOCAL REACH</span><h2 className="mt-2 text-xl font-bold">Beneficiaries by city</h2>
            <p className="muted mt-2 text-sm">Based on each beneficiary’s currently recorded city.</p>
            <DonutChart centerLabel={stats.beneficiaries} items={cityBars.rows.map((item) => ({ label: item.label, value: item.count }))} />
          </section>
        </div>
        <p className="muted mt-8 text-sm leading-6">
          Beneficiary totals include all registered records when no program is selected; with a program filter, they include those ever enrolled in it.
          Learning counts people currently active in School Adoption or Skill Development. Placements count distinct people with a recorded outcome, not verified current employment.
          Donations are pooled, so the donor count is organization-wide. Organization records do not represent the number of people they serve. Fictional placement examples are included.
        </p>
      </main>
    </>
  );
}
