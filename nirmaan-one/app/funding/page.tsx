import { Suspense } from "react";
import Link from "next/link";
import { pool } from "@/lib/db";
import { requireStaff } from "@/lib/require-staff";
import { formatMoney as money, getFundingSummary, getProgramSpending } from "@/lib/funding";
import AppHeader from "../components/app-header";
import { addDonor, addDonation, addSpending } from "./actions";

type Props = { searchParams: Promise<{ message?: string }> };
type Donor = { id: string; name: string; since: string; total: string };
type Totals = { beneficiaries: string };
type Spending = { id: string; beneficiary_id: string; beneficiary: string; program: string; amount: string; spent_on: string; description: string };
type Enrollment = { id: string; beneficiary: string; program: string; start_date: string; exit_date: string | null };

const messages: Record<string, string> = {
  "donor-added": "Donor added.",
  "donation-added": "Donation recorded in the shared pool.",
  "spending-added": "Program spending recorded.",
  invalid: "Check the form fields: enter a valid past or current date and a positive amount with up to two decimal places.",
  "donor-date": "The donor was not found or the donation date is before the association date.",
  "enrollment-date": "The beneficiary must be enrolled in the program on the spending date.",
  insufficient: "This expense exceeds the available pooled funds.",
};

export default function FundingPage(props: Props) {
  return <Suspense fallback={<main className="page-shell">Loading funding dashboard...</main>}><FundingContent {...props} /></Suspense>;
}

async function FundingContent({ searchParams }: Props) {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  const [donors, totals, summary, programs, spending, enrollments] = await Promise.all([
    pool.query<Donor>(`SELECT d.id, d.name, to_char(d.associated_since, 'YYYY-MM-DD') AS since,
      COALESCE(sum(n.amount), 0)::text AS total FROM donor d LEFT JOIN donation n ON n.donor_id = d.id
      GROUP BY d.id ORDER BY d.name, d.id`),
    pool.query<Totals>(`SELECT count(DISTINCT e.beneficiary_id)::text AS beneficiaries
      FROM program_spending s JOIN enrollment e ON e.id = s.enrollment_id`),
    getFundingSummary(),
    getProgramSpending(),
    pool.query<Spending>(`SELECT s.id, b.id AS beneficiary_id, b.name AS beneficiary, p.name AS program, s.amount::text,
      to_char(s.spent_on, 'YYYY-MM-DD') AS spent_on, s.description
      FROM program_spending s JOIN enrollment e ON e.id = s.enrollment_id
      JOIN beneficiary b ON b.id = e.beneficiary_id JOIN program p ON p.id = e.program_id
      ORDER BY s.spent_on DESC, s.id DESC`),
    pool.query<Enrollment>(`SELECT e.id, b.name AS beneficiary, p.name AS program,
      to_char(e.start_date, 'YYYY-MM-DD') AS start_date, to_char(e.exit_date, 'YYYY-MM-DD') AS exit_date
      FROM enrollment e JOIN beneficiary b ON b.id = e.beneficiary_id
      JOIN program p ON p.id = e.program_id ORDER BY b.name, p.name, e.id`),
  ]);
  const result = totals.rows[0];
  const message = (await searchParams).message;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <AppHeader name={session.user.name} isAdmin={isAdmin} current="funding" />
      <main className="page-shell">
        <span className="eyebrow">SHARED IMPACT</span>
        <h1 className="page-title">Funding dashboard</h1>
        <p className="page-intro">Donations enter a shared INR pool. Nirmaan decides how funds are used across programs and beneficiaries.</p>
        <p className="mt-2 text-sm muted">Spending, remaining funds and beneficiaries are shown for the pool, not attributed to individual donors.</p>
        {message && Object.hasOwn(messages, message) && <p role="status" className="panel panel-body mt-5">{messages[message]}</p>}

        <div className="card-grid mt-8">
          <div className="panel panel-body"><p className="muted text-sm">Total donated</p><p className="mt-2 text-2xl font-bold">{money(summary.donated)}</p></div>
          <div className="panel panel-body"><p className="muted text-sm">Total spent</p><p className="mt-2 text-2xl font-bold">{money(summary.spent)}</p></div>
          <div className="panel panel-body"><p className="muted text-sm">Pool remaining</p><p className="mt-2 text-2xl font-bold">{money(summary.balance)}</p></div>
          <div className="panel panel-body"><p className="muted text-sm">Beneficiaries with recorded spending</p><p className="mt-2 text-2xl font-bold">{result.beneficiaries}</p></div>
        </div>
        <p className="mt-3 text-sm muted">A beneficiary can be a person or an organization; organization counts do not represent the individuals they serve.</p>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Donors</h2>
          <p className="muted mt-2 text-sm">Contributions are pooled; individual donor balances and beneficiary counts are not calculated.</p>
          {donors.rows.length === 0 ? <p className="mt-4 muted">No donors recorded yet.</p> : (
            <ul className="card-grid mt-4">{donors.rows.map((d) => (
              <li key={d.id} className="panel panel-body">
                <h3 className="font-bold">{d.name}</h3>
                <p className="muted mt-2 text-sm">Associated since: {d.since}</p>
                <p className="mt-2">Total contributed: <strong>{money(d.total)}</strong></p>
              </li>
            ))}</ul>
          )}
        </section>

        <section className="mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold">Spending by program</h2>
            <Link href="/funding/spending" className="arrow-link" aria-label={`View spending for all ${programs.length} programs`} title="View all program spending">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" /></svg>
            </Link>
          </div>
          <p className="muted mt-2 text-sm">Top {Math.min(6, programs.length)} of {programs.length} programs by recorded spending.</p>
          <ul className="card-grid mt-4">{programs.slice(0, 6).map((p) => (
            <li key={p.id} className="panel panel-body">
              {p.area && <span className="pill">{p.area}</span>}
              <h3 className="mt-3 font-bold">{p.name}</h3>
              <p className="mt-2">Spent: <strong>{money(p.spent)}</strong></p>
              <p className="muted mt-1 text-sm">{p.beneficiaries} distinct beneficiaries with recorded spending</p>
            </li>
          ))}</ul>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Beneficiary spending</h2>
          {spending.rows.length === 0 ? <p className="mt-4 muted">No spending recorded yet.</p> : (
            <ul className="mt-4 space-y-3">{spending.rows.map((s) => (
              <li key={s.id} className="panel panel-body">
                <p className="font-bold"><Link className="text-link" href={`/beneficiaries/${s.beneficiary_id}`}>{s.beneficiary}</Link> <span className="muted font-normal">· {s.program}</span></p>
                <p className="mt-2">{money(s.amount)} · {s.spent_on}</p>
                <p className="muted mt-1 text-sm">{s.description}</p>
              </li>
            ))}</ul>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Record funding</h2>
          <div className="card-grid mt-4">
            <form action={addDonor} className="panel panel-body space-y-4">
              <h3 className="font-bold">Add donor</h3>
              <label className="block text-sm">Name<input className="field mt-1" name="name" required maxLength={200} /></label>
              <label className="block text-sm">Associated since<input className="field mt-1" name="associated_since" type="date" max={today} required /></label>
              <button className="button button-primary">Add donor</button>
            </form>
            <form action={addDonation} className="panel panel-body space-y-4">
              <h3 className="font-bold">Record donation</h3>
              <label className="block text-sm">Donor<select name="donor_id" className="field mt-1" required defaultValue=""><option value="" disabled>Select donor</option>{donors.rows.map((d) => <option value={d.id} key={d.id}>{d.name} (#{d.id})</option>)}</select></label>
              <label className="block text-sm">Amount (INR)<input className="field mt-1" name="amount" type="number" min="0.01" max="999999999999.99" step="0.01" required /></label>
              <label className="block text-sm">Donation date<input className="field mt-1" name="donated_on" type="date" max={today} required /></label>
              <button className="button button-primary" disabled={donors.rows.length === 0}>Record donation</button>
            </form>
            <form action={addSpending} className="panel panel-body space-y-4">
              <h3 className="font-bold">Record program spending</h3>
              <label className="block text-sm">Beneficiary and enrollment<select name="enrollment_id" className="field mt-1" required defaultValue=""><option value="" disabled>Select enrollment</option>{enrollments.rows.map((e) => <option value={e.id} key={e.id}>{e.beneficiary} — {e.program} ({e.start_date} to {e.exit_date ?? "present"})</option>)}</select></label>
              <label className="block text-sm">Amount (INR)<input className="field mt-1" name="amount" type="number" min="0.01" max="999999999999.99" step="0.01" required /></label>
              <label className="block text-sm">Spending date<input className="field mt-1" name="spent_on" type="date" max={today} required /></label>
              <label className="block text-sm">Purpose<input className="field mt-1" name="description" maxLength={500} required /></label>
              <button className="button button-primary" disabled={enrollments.rows.length === 0}>Record spending</button>
            </form>
          </div>
        </section>
      </main>
    </>
  );
}
