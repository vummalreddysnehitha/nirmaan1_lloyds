"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { isValidId } from "@/lib/ids";
import { requireStaff } from "@/lib/require-staff";

function field(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value <= new Date().toISOString().slice(0, 10);
}

function validAmount(value: string): boolean {
  return /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(value) && Number(value) > 0;
}

function finish(message: string): never {
  revalidatePath("/funding");
  redirect(`/funding?message=${message}`);
}

export async function addDonor(data: FormData) {
  await requireStaff();
  const name = field(data, "name");
  const date = field(data, "associated_since");
  if (!name || name.length > 200 || !validDate(date)) finish("invalid");
  await pool.query("INSERT INTO donor (name, associated_since) VALUES ($1, $2)", [name, date]);
  finish("donor-added");
}

export async function addDonation(data: FormData) {
  await requireStaff();
  const donor = field(data, "donor_id");
  const amount = field(data, "amount");
  const date = field(data, "donated_on");
  if (!isValidId(donor) || !validAmount(amount) || !validDate(date)) finish("invalid");

  const result = await pool.query(
    `INSERT INTO donation (donor_id, amount, donated_on)
     SELECT id, $2::numeric, $3::date FROM donor
     WHERE id = $1 AND associated_since <= $3::date RETURNING id`,
    [donor, amount, date]
  );
  if (!result.rowCount) finish("donor-date");
  finish("donation-added");
}

export async function addSpending(data: FormData) {
  await requireStaff();
  const enrollment = field(data, "enrollment_id");
  const amount = field(data, "amount");
  const date = field(data, "spent_on");
  const description = field(data, "description");
  if (!isValidId(enrollment) || !validAmount(amount) || !validDate(date) || !description || description.length > 500) finish("invalid");

  const client = await pool.connect();
  let outcome = "spending-added";
  try {
    await client.query("BEGIN");
    // Serialize spending checks so concurrent requests cannot overspend the pool.
    await client.query("SELECT pg_advisory_xact_lock(78264123)");
    const result = await client.query<{ enrolled: boolean; affordable: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM enrollment WHERE id = $1
           AND start_date <= $3::date AND (exit_date IS NULL OR exit_date >= $3::date)
       ) AS enrolled,
       (SELECT COALESCE(sum(amount), 0) FROM donation)
         - (SELECT COALESCE(sum(amount), 0) FROM program_spending) >= $2::numeric AS affordable`,
      [enrollment, amount, date]
    );
    if (!result.rows[0].enrolled) outcome = "enrollment-date";
    else if (!result.rows[0].affordable) outcome = "insufficient";
    else await client.query(
      "INSERT INTO program_spending (enrollment_id, amount, spent_on, description) VALUES ($1, $2, $3, $4)",
      [enrollment, amount, date, description]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  finish(outcome);
}
