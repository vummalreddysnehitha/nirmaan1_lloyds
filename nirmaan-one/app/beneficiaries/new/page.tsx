import { Suspense } from "react";
import Link from "next/link";
import { requireStaff } from "@/lib/require-staff";
import AppHeader from "../../components/app-header";
import BeneficiaryForm from "./beneficiary-form";

export default function NewBeneficiaryPage() {
  return <Suspense fallback={<main className="page-shell">Loading...</main>}><Content /></Suspense>;
}

async function Content() {
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");
  return (
    <>
      <AppHeader name={session.user.name} isAdmin={isAdmin} current="beneficiaries" />
      <main className="page-shell">
        <div className="mx-auto w-full max-w-xl">
        <Link href="/beneficiaries" className="text-link text-sm">← Back to beneficiaries</Link>
        <h1 className="page-title mt-6">Add beneficiary</h1>
        <p className="page-intro">Search existing beneficiaries first to help avoid duplicates. A unique ID is assigned automatically.</p>
        <BeneficiaryForm />
        </div>
      </main>
    </>
  );
}
