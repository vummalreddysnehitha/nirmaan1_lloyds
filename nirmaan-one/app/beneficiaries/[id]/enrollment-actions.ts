"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { isValidId } from "@/lib/ids";
import { requireStaff } from "@/lib/require-staff";

export async function completeEnrollment(beneficiaryId: string, data: FormData) {
  await requireStaff();
  if (!isValidId(beneficiaryId)) throw new Error("Invalid beneficiary ID");
  const field = (name: string) => {
    const item = data.get(name);
    return typeof item === "string" ? item.trim() : "";
  };
  const enrollment = field("enrollment_id");
  const date = field("completed_on");
  const parsed = new Date(`${date}T00:00:00Z`);
  const path = `/beneficiaries/${beneficiaryId}`;
  if (!isValidId(enrollment) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000-") ||
      !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ||
      date > new Date().toISOString().slice(0, 10)) {
    redirect(`${path}?enrollment=invalid`);
  }
  // Only an active enrollment of this beneficiary can be completed, on or after its start date.
  const result = await pool.query(
    `UPDATE enrollment SET status = 'completed', exit_date = $3::date
     WHERE id = $1 AND beneficiary_id = $2 AND lower(trim(status)) = 'active' AND start_date <= $3::date
     RETURNING id`,
    [enrollment, beneficiaryId, date]
  );
  revalidatePath(path);
  revalidatePath("/opportunities");
  revalidatePath("/dashboard");
  redirect(`${path}?enrollment=${result.rowCount ? "completed" : "not-completed"}`);
}
