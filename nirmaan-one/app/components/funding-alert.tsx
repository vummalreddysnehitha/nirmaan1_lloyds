import Link from "next/link";
import { formatMoney, getFundingSummary } from "@/lib/funding";

export default async function FundingAlert() {
  const summary = await getFundingSummary();
  if (summary.status !== "low" && summary.status !== "deficit") return null;

  const deficit = summary.status === "deficit";
  return (
    <aside
      role="status"
      aria-label="Funding alert"
      className={`border-b px-4 py-3 ${deficit ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-950"}`}
    >
      <div className="mx-auto max-w-[1136px] text-sm">
        <p className="font-bold">{deficit ? "Funding deficit" : "Low funding balance"}</p>
        <p className="mt-1">
          {deficit
            ? `Spending exceeds donations by ${formatMoney(summary.deficit)}.`
            : "The remaining pool is at or below 20% of total donations."}
          {" "}Donated: {formatMoney(summary.donated)} · Spent: {formatMoney(summary.spent)} · Balance: {formatMoney(summary.balance)}.
          {" "}<Link href="/funding" className="font-bold underline">View funding details</Link>
        </p>
      </div>
    </aside>
  );
}
