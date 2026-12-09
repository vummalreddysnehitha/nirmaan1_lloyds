"use server";

import { DatabaseError } from "pg";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "../../../lib/db";
import { getSkillingRecommendations } from "../../../lib/eligibility";
import { isValidId } from "../../../lib/ids";
import { requireStaff } from "../../../lib/require-staff";

const statuses = ["pending", "contacted", "accepted", "dismissed"] as const;
const reason =
  "Example rule: at least 18, completed School Adoption, lives in an offered city, and has no recorded enrollment in Skill Development.";

function profilePath(id: string) {
  return `/beneficiaries/${id}`;
}

function isDuplicateReferral(error: unknown): boolean {
  return error instanceof DatabaseError &&
    error.code === "23505" &&
    error.constraint === "referral_one_active_per_program";
}

export async function createReferral(beneficiaryId: string) {
  // Require the user to be a staff member.
  await requireStaff();

  if (!isValidId(beneficiaryId)) throw new Error("Invalid beneficiary ID");

  const recommendations = await getSkillingRecommendations(pool, beneficiaryId);
  if (recommendations.length !== 1) {
    redirect(`${profilePath(beneficiaryId)}?referral=not-eligible`);
  }

  let duplicate = false;
  try {
    await pool.query(
      "INSERT INTO referral (beneficiary_id, target_program_id, reason, status) VALUES ($1, $2, $3, 'pending')",
      [beneficiaryId, recommendations[0].program_id, reason]
    );
  } catch (error) {
    if (!isDuplicateReferral(error)) throw error;
    duplicate = true;
  }

  revalidatePath(profilePath(beneficiaryId));
  revalidatePath("/opportunities");
  redirect(`${profilePath(beneficiaryId)}?referral=${duplicate ? "duplicate" : "created"}`);
}

export async function updateReferralStatus(
  beneficiaryId: string,
  referralId: string,
  formData: FormData
) {
  // Require the user to be a staff member.
  await requireStaff();

  const status = formData.get("status");
  if (!isValidId(beneficiaryId) || !isValidId(referralId) ||
      typeof status !== "string" || !statuses.some((item) => item === status)) {
    throw new Error("Invalid referral or status");
  }

  let duplicate = false;
  try {
    const result = await pool.query(
      "UPDATE referral SET status = $1 WHERE id = $2 AND beneficiary_id = $3",
      [status, referralId, beneficiaryId]
    );
    if (result.rowCount !== 1) throw new Error("Referral not found");
  } catch (error) {
    if (!isDuplicateReferral(error)) throw error;
    duplicate = true;
  }

  revalidatePath(profilePath(beneficiaryId));
  revalidatePath("/opportunities");
  redirect(`${profilePath(beneficiaryId)}?referral=${duplicate ? "duplicate" : "updated"}`);
}
