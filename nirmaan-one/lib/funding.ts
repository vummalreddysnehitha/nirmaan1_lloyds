import { cache } from "react";
import { pool } from "./db";

export type FundingSummary = {
  donated: string;
  spent: string;
  balance: string;
  deficit: string;
  status: "empty" | "healthy" | "low" | "deficit";
};

export const getFundingSummary = cache(async (): Promise<FundingSummary> => {
  const result = await pool.query<FundingSummary>(`
    SELECT donated::text, spent::text, (donated - spent)::text AS balance,
           GREATEST(spent - donated, 0)::text AS deficit,
           CASE WHEN spent > donated THEN 'deficit'
                WHEN donated = 0 THEN 'empty'
                WHEN (donated - spent) * 5 <= donated THEN 'low'
                ELSE 'healthy' END AS status
    FROM (SELECT (SELECT COALESCE(sum(amount), 0) FROM donation) AS donated,
                 (SELECT COALESCE(sum(amount), 0) FROM program_spending) AS spent) totals
  `);
  return result.rows[0];
});

export function formatMoney(value: string): string {
  const negative = value.startsWith("-");
  const [whole, fraction = "00"] = (negative ? value.slice(1) : value).split(".");
  const last = whole.slice(-3);
  const prefix = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}₹${prefix ? `${prefix},` : ""}${last}.${fraction.padEnd(2, "0")}`;
}

export type ProgramSpending = { id: string; name: string; area: string | null; spent: string; beneficiaries: string };

/** Recorded spending per program, highest first. */
export async function getProgramSpending() {
  const result = await pool.query<ProgramSpending>(`SELECT p.id, p.name, a.name AS area, COALESCE(sum(s.amount), 0)::text AS spent,
      count(DISTINCT CASE WHEN s.id IS NOT NULL THEN e.beneficiary_id END)::text AS beneficiaries
    FROM program p LEFT JOIN program_area a ON a.id = p.area_id
    LEFT JOIN enrollment e ON e.program_id = p.id LEFT JOIN program_spending s ON s.enrollment_id = e.id
    GROUP BY p.id, a.name ORDER BY COALESCE(sum(s.amount), 0) DESC, p.name, p.id`);
  return result.rows;
}
