import type { Pool } from "pg";

type Recommendation = {
  beneficiary_id: string;
  beneficiary_name: string;
  program_id: string;
  program_name: string;
  area_name: string | null;
  referral_status: string | null;
};

export const skillingEligibilityReason =
  "At least 18, completed School Adoption, lives in an offered city, and has no recorded enrollment in Skill Development.";

export async function getSkillingRecommendations(pool: Pool, beneficiaryId?: string) {
  const result = await pool.query<Recommendation>(
    `
      SELECT b.id AS beneficiary_id, b.name AS beneficiary_name,
             target.id AS program_id, target.name AS program_name, area.name AS area_name,
             latest_referral.status AS referral_status
      FROM beneficiary b
      JOIN program target ON target.name = 'Skill Development'
      LEFT JOIN program_area area ON area.id = target.area_id
      LEFT JOIN LATERAL (
        SELECT r.status
        FROM referral r
        WHERE r.beneficiary_id = b.id AND r.target_program_id = target.id
        ORDER BY (LOWER(TRIM(r.status)) IN ('pending', 'contacted', 'accepted')) DESC, r.id DESC
        LIMIT 1
      ) latest_referral ON true
      WHERE ($1::bigint IS NULL OR b.id = $1::bigint)
        AND b.beneficiary_kind = 'person'
        AND EXISTS (
          SELECT 1 FROM program_city pc
          WHERE pc.program_id = target.id AND lower(trim(pc.city)) = lower(trim(b.city))
        )
        AND b.date_of_birth <= CURRENT_DATE - INTERVAL '18 years'
        AND EXISTS (
          SELECT 1
          FROM enrollment e
          JOIN program p ON p.id = e.program_id
          WHERE e.beneficiary_id = b.id
            AND p.name = 'School Adoption'
            AND LOWER(TRIM(e.status)) = 'completed'
        )
        AND NOT EXISTS (
          SELECT 1
          FROM enrollment e
          WHERE e.beneficiary_id = b.id AND e.program_id = target.id
        )
      ORDER BY b.name, b.id, target.id
    `,
    [beneficiaryId ?? null]
  );

  return result.rows;
}
