import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/require-staff";
import CreateStaffForm from "./create-staff-form";
import AppHeader from "../components/app-header";

export default function StaffPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading...</main>}>
      <StaffContent />
    </Suspense>
  );
}

async function StaffContent() {
  const session = await requireStaff();
  if (!(session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin")) {
    redirect("/beneficiaries");
  }

  return (
    <>
    <AppHeader name={session.user.name} isAdmin />
    <main className="page-shell">
      <div className="mx-auto w-full max-w-md">
      <Link href="/beneficiaries" className="text-link text-sm">← Back to beneficiaries</Link>
      <h1 className="page-title mt-6">Create staff account</h1>
      <p className="page-intro">New accounts receive the program staff role, not the admin role.</p>
      <CreateStaffForm />
      </div>
    </main>
    </>
  );
}
