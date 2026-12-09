import { Suspense } from "react";
import Link from "next/link";
import { requireStaff } from "@/lib/require-staff";
import { formatMoney as money, getFundingSummary, getProgramSpending } from "@/lib/funding";
import AppHeader from "../../components/app-header";

export default function ProgramSpendingPage() {
  return <Suspense fallback={<main className="page-shell">Loading program spending...</main>}><ProgramSpendingContent /></Suspense>;
}

async function ProgramSpendingContent() {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  const [programs, summary] = await Promise.all([getProgramSpending(), getFundingSummary()]);
  const withSpending = programs.filter((p) => Number(p.spent) > 0).length;

  return (
    <>
      <AppHeader name={session.user.name} isAdmin={isAdmin} current="funding" />
      <main className="page-shell">
        <Link href="/funding" className="text-link text-sm">&larr; Back to funding</Link>
        <span className="eyebrow mt-6 block">SHARED IMPACT</span>
        <h1 className="page-title">Spending by program</h1>
        <p className="page-intro">
          Recorded spending for every program, highest first. Total spent: <strong>{money(summary.spent)}</strong> across{" "}
          {withSpending} of {programs.length} programs.
        </p>
        {programs.length === 0 ? (
          <p className="panel panel-body muted mt-8">No programs recorded yet.</p>
        ) : (
          <div className="panel mt-8 overflow-x-auto">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Program</th>
                  <th scope="col">Program area</th>
                  <th scope="col" className="text-right">Spent</th>
                  <th scope="col" className="text-right">Beneficiaries with recorded spending</th>
                </tr>
              </thead>
              <tbody>
                {programs.map((p, index) => (
                  <tr key={p.id}>
                    <td className="muted">{index + 1}</td>
                    <th scope="row" className="font-semibold">{p.name}</th>
                    <td>{p.area ?? "—"}</td>
                    <td className={`text-right ${Number(p.spent) > 0 ? "font-semibold" : "muted"}`}>{money(p.spent)}</td>
                    <td className="text-right">{p.beneficiaries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted mt-4 text-sm">Spending is drawn from the shared pool and is not attributed to individual donors.</p>
      </main>
    </>
  );
}
