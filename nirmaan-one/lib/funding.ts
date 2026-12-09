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
