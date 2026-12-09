"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { isValidId } from "@/lib/ids";
import { requireStaff } from "@/lib/require-staff";

export async function recordPlacement(beneficiaryId: string, data: FormData) {
  await requireStaff();
  if (!isValidId(beneficiaryId)) throw new Error("Invalid beneficiary ID");
  const field = (name: string) => {
    const item = data.get(name);
    return typeof item === "string" ? item.trim() : "";
  };
  const enrollment = field("enrollment_id");
  const date = field("placement_date");
  const employer = field("employer");
  const title = field("job_title");
  const parsed = new Date(`${date}T00:00:00Z`);
  const path = `/beneficiaries/${beneficiaryId}`;
  if (!isValidId(enrollment) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000-") ||
      !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ||
      date > new Date().toISOString().slice(0, 10) || !employer || employer.length > 200 ||
      !title || title.length > 200) {
    redirect(`${path}?placement=invalid`);
  }
  const result = await pool.query(
    `INSERT INTO placement_outcome (enrollment_id, placement_date, employer, job_title)
     SELECT e.id, $3::date, $4, $5 FROM enrollment e
     JOIN beneficiary b ON b.id = e.beneficiary_id
     WHERE e.id = $1 AND b.id = $2 AND b.beneficiary_kind = 'person' AND e.start_date <= $3::date
     ON CONFLICT (enrollment_id) DO NOTHING RETURNING id`,
    [enrollment, beneficiaryId, date, employer, title]
  );
  revalidatePath(path);
  revalidatePath("/dashboard");
  redirect(`${path}?placement=${result.rowCount ? "created" : "not-created"}`);
}
