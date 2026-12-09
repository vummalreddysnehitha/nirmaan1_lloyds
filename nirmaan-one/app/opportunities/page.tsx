import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { pool } from "@/lib/db";
import { getSkillingRecommendations, skillingEligibilityReason } from "@/lib/eligibility";
import { requireStaff } from "@/lib/require-staff";
import AppHeader from "../components/app-header";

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
  const opportunities = await getSkillingRecommendations(pool);

  return (
    <>
    <AppHeader name={session.user.name} isAdmin={isAdmin} current="opportunities" />
    <main className="page-shell">
      <span className="eyebrow">WHAT COMES NEXT</span>
      <h1 className="page-title">Opportunities</h1>
      <p className="page-intro">
        Beneficiaries who currently match the example Skill Development rule.
        Staff must review each recommendation before referring someone.
      </p>
      <p className="mt-2 text-sm text-gray-600">
        Only currently eligible beneficiaries appear here. Referral status shows
        an active referral if one exists, otherwise the most recently created referral.
      </p>
      <p className="mt-6 font-medium">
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
    </main>
    </>
  );
}
