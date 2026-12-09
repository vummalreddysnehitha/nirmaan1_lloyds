import { pool } from "./db";

export type BeneficiaryDetails = {
  id: string;
  public_id: string;
  name: string;
  beneficiary_kind: string;
  organization_type: string | null;
  date_of_birth: string | null;
  phone_masked: string | null;
  government_id_masked: string | null;
  government_id_is_demo: boolean;
  email: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  interests_education: string | null;
  gender: string | null;
  education_level: string | null;
  is_stem: boolean | null;
};

const columns = `id, public_id, name, beneficiary_kind, organization_type,
  to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
  CASE WHEN phone IS NULL OR length(phone) = 0 THEN NULL
       WHEN length(regexp_replace(phone, '[^0-9]', '', 'g')) <= 2 THEN '********'
       ELSE repeat('*', length(regexp_replace(phone, '[^0-9]', '', 'g')) - 2)
            || right(regexp_replace(phone, '[^0-9]', '', 'g'), 2) END AS phone_masked,
  CASE WHEN government_id IS NULL THEN NULL
       ELSE repeat('*', length(government_id) - 2) || right(government_id, 2) END AS government_id_masked,
  government_id_is_demo, email, address, city, country, interests_education,
  gender, education_level, is_stem`;

export async function listBeneficiaries(q: string, city: string) {
  const result = await pool.query<BeneficiaryDetails>(
    `SELECT ${columns} FROM beneficiary
     WHERE (position(lower($1) in lower(name)) > 0 OR position(lower($1) in lower(public_id)) > 0)
       AND ($2 = '' OR lower(trim(city)) = lower(trim($2)))
     ORDER BY name, id`,
    [q, city]
  );
  return result.rows;
}

export async function getBeneficiary(id: string) {
  const result = await pool.query<BeneficiaryDetails>(
    `SELECT ${columns} FROM beneficiary WHERE id = $1`, [id]
  );
  return result.rows[0];
}

export async function getBeneficiaryCities() {
  const result = await pool.query<{ city: string }>(
    `SELECT DISTINCT trim(city) AS city FROM beneficiary
     WHERE city IS NOT NULL AND trim(city) <> '' ORDER BY city`
  );
  return result.rows.map((row) => row.city);
}
