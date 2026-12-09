"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { requireStaff } from "@/lib/require-staff";
import { EDUCATION_OPTIONS } from "@/lib/course-suggestions/options";

export type FormState = { error: string };

export async function createBeneficiary(_previous: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const field = (name: string) => {
    const value = data.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const name = field("name");
  const kind = field("beneficiary_kind");
  const organizationType = field("organization_type");
  const dob = field("date_of_birth");
  const phone = field("phone");
  const email = field("email");
  const address = field("address");
  const city = field("city");
  const governmentId = field("government_id");
  const interestsEducation = field("interests_education");
  const gender = field("gender");
  const educationLevel = field("education_level");
  const isStem = field("is_stem");
  if (!name || name.length > 200 || !["person", "organization"].includes(kind)) {
    return { error: "Enter a name and select a valid beneficiary type." };
  }
  if (kind === "organization" && (!organizationType || organizationType.length > 100)) {
    return { error: "Enter an organization type of up to 100 characters." };
  }
  if (!city || city.length > 100 || !/^[0-9]{10}$/.test(governmentId)) {
    return { error: "Enter a city in India and a 10-digit government ID." };
  }
  if (kind === "person" && dob) {
    const date = new Date(`${dob}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob.startsWith("0000-") ||
        !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dob ||
        dob > new Date().toISOString().slice(0, 10)) {
      return { error: "Enter a valid date of birth that is not in the future." };
    }
  }
  if (phone.length > 30 || email.length > 255 || address.length > 1000 || interestsEducation.length > 1000 ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { error: "Check the contact details and enter a valid email address." };
  }

  if ((gender && !["female", "male", "other"].includes(gender)) ||
      (educationLevel && !EDUCATION_OPTIONS.some((option) => option.value === educationLevel)) ||
      (isStem && !["yes", "no"].includes(isStem))) {
    return { error: "Select a valid gender, education level and STEM background, or leave them blank." };
  }
  const person = kind === "person";

  const result = await pool.query<{ id: string }>(
    `INSERT INTO beneficiary (name, beneficiary_kind, organization_type, date_of_birth, phone, email, address, city, country, government_id, interests_education,
                              gender, education_level, is_stem)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'India', $9, $10, $11, $12, $13) RETURNING id`,
    [name, kind, kind === "organization" ? organizationType : null,
      kind === "person" && dob ? dob : null, phone || null, email || null, address || null, city, governmentId, interestsEducation || null,
      person && gender ? gender : null, person && educationLevel ? educationLevel : null,
      person && isStem ? isStem === "yes" : null]
  );
  revalidatePath("/beneficiaries");
  redirect(`/beneficiaries/${result.rows[0].id}?created=1`);
}
