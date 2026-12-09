import Link from "next/link";
import { formatMoney, getFundingSummary } from "@/lib/funding";

type Tier = "critical" | "low" | "moderate" | "healthy";

// Share of total donations still unspent. Thresholds: ≤10% red, ≤20% orange, ≤40% yellow, above that green.
function tierFor(donated: number, balance: number, deficit: boolean): Tier {
  if (deficit) return "critical";
  const remaining = donated > 0 ? balance / donated : 0;
  if (remaining <= 0.1) return "critical";
  if (remaining <= 0.2) return "low";
  if (remaining <= 0.4) return "moderate";
  return "healthy";
}

const tiers: Record<Tier, { title: string; className: string; icon: string }> = {
  critical: { title: "Critically low funding balance", className: "border-red-300 bg-red-50 text-red-900", icon: "!" },
  low: { title: "Low funding balance", className: "border-orange-300 bg-orange-50 text-orange-950", icon: "!" },
  moderate: { title: "Funding balance needs attention", className: "border-yellow-300 bg-yellow-50 text-yellow-950", icon: "i" },
  healthy: { title: "Healthy funding balance", className: "border-green-300 bg-green-50 text-green-950", icon: "✓" },
};

const iconClass: Record<Tier, string> = {
  critical: "bg-red-600",
  low: "bg-orange-500",
  moderate: "bg-yellow-500",
  healthy: "bg-green-600",
};

export default async function FundingAlert() {
  const summary = await getFundingSummary();
  if (summary.status === "empty") return null;

  const deficit = summary.status === "deficit";
  const donated = Number(summary.donated);
  const balance = Number(summary.balance);
  const tier = tierFor(donated, balance, deficit);
  const remainingPercent = donated > 0 ? Math.max(0, Math.round((balance / donated) * 100)) : 0;
  const { title, className, icon } = tiers[tier];

  return (
    <aside role="status" aria-label="Funding status" className={`border-b px-4 py-3 ${className}`}>
      <div className="mx-auto flex max-w-[1136px] items-start gap-3 text-sm">
        <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${iconClass[tier]}`} aria-hidden="true">{icon}</span>
        <div>
          <p className="font-bold">{deficit ? "Funding deficit" : title}</p>
          <p className="mt-1">
            {deficit
              ? `Spending exceeds donations by ${formatMoney(summary.deficit)}.`
              : `${remainingPercent}% of total donations remains in the pool.`}
            {" "}Donated: {formatMoney(summary.donated)} · Spent: {formatMoney(summary.spent)} · Balance: {formatMoney(summary.balance)}.
            {" "}<Link href="/funding" className="font-bold underline">View funding details</Link>
          </p>
        </div>
      </div>
    </aside>
  );
}
