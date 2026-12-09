"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { isValidId } from "@/lib/ids";
import { requireStaff } from "@/lib/require-staff";

function value(data: FormData, key: string): string {
  const field = data.get(key);
  return typeof field === "string" ? field.trim() : "";
}

function finish(message: string): never {
  revalidatePath("/programs");
  redirect(`/programs?message=${message}`);
}

export async function addProgramCity(data: FormData) {
  await requireStaff();
  const programId = value(data, "program_id");
  const city = value(data, "city");
  if (!isValidId(programId) || !city || city.length > 100) finish("invalid");
  const result = await pool.query(
    `INSERT INTO program_city (program_id, city)
     SELECT id, $2 FROM program WHERE id = $1 ON CONFLICT DO NOTHING RETURNING id`,
    [programId, city]
  );
  if (!result.rowCount) finish("city-not-added");
  finish("city-added");
}

export async function enrollBeneficiary(data: FormData) {
  await requireStaff();
  const programId = value(data, "program_id");
  const beneficiaryId = value(data, "beneficiary_id");
  const start = value(data, "start_date");
  const date = new Date(`${start}T00:00:00Z`);
  if (!isValidId(programId) || !isValidId(beneficiaryId) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(start) || start.startsWith("0000-") ||
      !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== start ||
      start > new Date().toISOString().slice(0, 10)) finish("invalid");

  const result = await pool.query(
    `INSERT INTO enrollment (beneficiary_id, program_id, status, start_date)
     SELECT b.id, p.id, 'active', $3::date
     FROM beneficiary b JOIN program p ON p.id = $2
     WHERE b.id = $1
       AND EXISTS (
         SELECT 1 FROM program_city pc
         WHERE pc.program_id = p.id AND lower(trim(pc.city)) = lower(trim(b.city))
       )
     ON CONFLICT (beneficiary_id, program_id) WHERE lower(trim(status)) = 'active'
     DO NOTHING RETURNING id`,
    [beneficiaryId, programId, start]
  );
  if (!result.rowCount) finish("not-enrolled");
  revalidatePath(`/beneficiaries/${beneficiaryId}`);
  revalidatePath("/beneficiaries");
  revalidatePath("/opportunities");
  revalidatePath("/funding");
  finish("enrolled");
}
