import Link from "next/link";
import { Suspense } from "react";
import { pool } from "@/lib/db";
import { requireStaff } from "@/lib/require-staff";
import AppHeader from "../components/app-header";
import { addProgramCity, enrollBeneficiary } from "./actions";

type Program = { id: string; name: string; type: string; area_name: string | null; beneficiary_count: string; cities: string[] };
type Beneficiary = { id: string; public_id: string; name: string; city: string | null };
type Props = { searchParams: Promise<{ message?: string }> };
const messages: Record<string, string> = {
  "city-added": "Program city added.",
  "city-not-added": "The program does not exist or that city is already listed.",
  enrolled: "Beneficiary enrolled successfully.",
  "not-enrolled": "Enrollment was not created: the beneficiary or program may not exist, the city may not match, or an active enrollment already exists.",
  invalid: "Check the selected beneficiary, program, city, and start date.",
};

export default function ProgramsPage(props: Props) {
  return <Suspense fallback={<main className="page-shell">Loading programs...</main>}><ProgramsContent {...props} /></Suspense>;
}

async function ProgramsContent({ searchParams }: Props) {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  const [result, beneficiaries] = await Promise.all([pool.query<Program>(
    `SELECT p.id, p.name, p.type, a.name AS area_name,
            count(DISTINCT e.beneficiary_id)::text AS beneficiary_count,
            ARRAY(SELECT pc.city FROM program_city pc WHERE pc.program_id = p.id ORDER BY pc.city) AS cities
     FROM program p LEFT JOIN program_area a ON a.id = p.area_id
     LEFT JOIN enrollment e ON e.program_id = p.id
     GROUP BY p.id, a.name ORDER BY a.name NULLS LAST, p.name`
  ), pool.query<Beneficiary>(
    "SELECT id, public_id, name, city FROM beneficiary ORDER BY name, id"
  )]);
  const message = (await searchParams).message;
  const today = new Date().toISOString().slice(0, 10);
  const areas = new Map<string, Program[]>();
  for (const program of result.rows) {
    const area = program.area_name ?? "Other programs";
    areas.set(area, [...(areas.get(area) ?? []), program]);
  }

  return (
    <>
      <AppHeader name={session.user.name} isAdmin={isAdmin} current="programs" />
      <main className="page-shell">
        <span className="eyebrow">OUR WORK</span>
        <h1 className="page-title">Programs</h1>
        <p className="page-intro">Explore our program areas and the interventions that support people and communities.</p>
        {message && Object.hasOwn(messages, message) && <p role="status" className="panel panel-body mt-5">{messages[message]}</p>}
        {areas.size === 0 && <p className="panel panel-body mt-8 muted">No programs recorded yet.</p>}
        {Array.from(areas, ([area, programs]) => (
          <section key={area} className="mt-10">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-[#203d34]">{area}</h2>
              <span className="muted text-sm">{programs.length} {programs.length === 1 ? "program" : "programs"}</span>
            </div>
            <ul className="card-grid">
              {programs.map((program) => (
                <li key={program.id} className="panel panel-body">
                  <span className="pill">{program.type}</span>
                  <h3 className="mt-4 text-lg font-bold">{program.name}</h3>
                  <p className="muted mt-3 text-sm">{program.beneficiary_count} distinct beneficiaries with recorded enrollments</p>
                  <p className="mt-4 text-sm"><strong>Offered in:</strong> {program.cities.length ? program.cities.join(", ") : "No cities configured"}</p>
                  <details className="mt-4">
                    <summary className="text-link cursor-pointer text-sm">Add offered city</summary>
                    <form action={addProgramCity} className="mt-3 space-y-3">
                      <input type="hidden" name="program_id" value={program.id} />
                      <label className="block text-sm">City in India<input name="city" required maxLength={100} className="field mt-1" /></label>
                      <button className="button button-outline">Add city</button>
                    </form>
                  </details>
                  <details className="mt-4">
                    <summary className="text-link cursor-pointer text-sm">Map beneficiary</summary>
                    <form action={enrollBeneficiary} className="mt-3 space-y-3">
                      <input type="hidden" name="program_id" value={program.id} />
                      <label className="block text-sm">Beneficiary
                        <select name="beneficiary_id" required defaultValue="" className="field mt-1">
                          <option value="" disabled>Select beneficiary</option>
                          {beneficiaries.rows.filter((b) => b.city && program.cities.some((city) => city.trim().toLowerCase() === b.city?.trim().toLowerCase())).map((b) => (
                            <option key={b.id} value={b.id}>{b.name} ({b.public_id}) — {b.city}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm">Start date<input type="date" name="start_date" required max={today} defaultValue={today} className="field mt-1" /></label>
                      <p className="muted text-sm">Only beneficiaries in an offered city are listed. Enrollment is recorded as active.</p>
                      <button className="button button-primary">Enroll beneficiary</button>
                    </form>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <Link href="/beneficiaries" className="text-link mt-10 inline-block text-sm">Explore beneficiaries →</Link>
      </main>
    </>
  );
}
