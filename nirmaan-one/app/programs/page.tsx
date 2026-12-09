import Link from "next/link";
import { Suspense } from "react";
import { pool } from "@/lib/db";
import { requireStaff } from "@/lib/require-staff";
import AppHeader from "../components/app-header";

type Program = { id: string; name: string; type: string; area_name: string | null; beneficiary_count: string };

export default function ProgramsPage() {
  return <Suspense fallback={<main className="page-shell">Loading programs...</main>}><ProgramsContent /></Suspense>;
}

async function ProgramsContent() {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  const result = await pool.query<Program>(
    `SELECT p.id, p.name, p.type, a.name AS area_name,
            count(DISTINCT e.beneficiary_id)::text AS beneficiary_count
     FROM program p LEFT JOIN program_area a ON a.id = p.area_id
     LEFT JOIN enrollment e ON e.program_id = p.id
     GROUP BY p.id, a.name ORDER BY a.name NULLS LAST, p.name`
  );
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
