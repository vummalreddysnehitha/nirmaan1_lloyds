import { formatMoney } from "@/lib/funding";

type ChartItem = { label: string; value: string };
const colors = ["#377e64", "#db9064", "#7298b1", "#b6a1c8", "#ddb85d", "#8ba88a", "#c17776", "#6e8d92"];

function display(value: string, money: boolean) {
  return money ? formatMoney(value) : value;
}

export function ColumnChart({ items, money = false }: { items: ChartItem[]; money?: boolean }) {
  if (!items.length) return <p className="muted mt-6 text-sm">No recorded data for this selection yet.</p>;
  const max = Math.max(...items.map((item) => Number(item.value)));
  const roughStep = max > 0 ? max * 1.15 / 4 : 1;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const stepSize = money ? Math.ceil(roughStep / magnitude) * magnitude : Math.max(1, Math.ceil(roughStep / magnitude) * magnitude);
  const axisMax = stepSize * 4;
  const width = Math.max(460, 110 + items.length * 82);
  const plotWidth = width - 80;
  const plotHeight = 190;
  const left = 64;
  const top = 20;
  const step = plotWidth / items.length;
  const numberFormatter = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

  return (
    <figure className="mt-5">
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} 245`} role="img" aria-label="Column chart. Exact values are listed below." className="h-auto w-full min-w-[380px]">
          {[0, 1, 2, 3, 4].map((tick) => {
            const y = top + plotHeight - tick * plotHeight / 4;
            const tickValue = axisMax * tick / 4;
            return (
              <g key={tick}>
                <line x1={left} y1={y} x2={width - 16} y2={y} stroke="#e5ece5" />
                <text x={left - 8} y={y + 4} textAnchor="end" fill="#728077" fontSize="11">
                  {money ? "₹" : ""}{numberFormatter.format(tickValue)}
                </text>
              </g>
            );
          })}
          {items.map((item, index) => {
            const x = left + index * step + step / 2;
            const height = Number(item.value) / axisMax * plotHeight;
            return (
              <g key={`${item.label}-${index}`}>
                <rect x={x - Math.min(20, step * 0.3)} y={top + plotHeight - height} width={Math.min(40, step * 0.6)} height={height} rx="5" fill={colors[index % colors.length]} />
                <text x={x} y={top + plotHeight - height - 7} textAnchor="middle" fill="#355347" fontSize="11" fontWeight="bold">
                  {money ? `₹${numberFormatter.format(Number(item.value))}` : item.value}
                </text>
                <text x={x} y={top + plotHeight + 20} textAnchor="middle" fill="#728077" fontSize="11">{index + 1}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        {items.map((item, index) => (
          <div key={`${item.label}-${index}`} className="flex items-start gap-2">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: colors[index % colors.length] }} aria-hidden="true" />
            <span><strong>{index + 1}.</strong> {item.label}: <strong>{display(item.value, money)}</strong></span>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}

export function DonutChart({ items, money = false, centerLabel }: { items: ChartItem[]; money?: boolean; centerLabel: string }) {
  const total = items.reduce((sum, item) => sum + Number(item.value), 0);
  if (!items.length || total <= 0) return <p className="muted mt-6 text-sm">No recorded data for this selection yet.</p>;
  const segments = items.reduce<Array<ChartItem & { length: number; start: number }>>((result, item) => {
    const previous = result[result.length - 1];
    return [...result, {
      ...item,
      length: Number(item.value) / total * 100,
      start: previous ? previous.start + previous.length : 0,
    }];
  }, []);
  return (
    <figure className="mt-5 flex flex-wrap items-center justify-center gap-8">
      <svg viewBox="0 0 160 160" role="img" aria-label="Donut chart. Exact values are listed in the legend." className="h-52 w-52 shrink-0">
        <circle cx="80" cy="80" r="55" fill="none" stroke="#edf1ea" strokeWidth="24" />
        {segments.map((item, index) => (
          <circle key={`${item.label}-${index}`} cx="80" cy="80" r="55" fill="none"
            stroke={colors[index % colors.length]} strokeWidth="24" pathLength="100"
            strokeDasharray={`${item.length} ${100 - item.length}`} strokeDashoffset={-item.start}
            transform="rotate(-90 80 80)" />
        ))}
        <text x="80" y="77" textAnchor="middle" fill="#203d34" fontWeight="bold" fontSize="19">{centerLabel}</text>
        <text x="80" y="96" textAnchor="middle" fill="#728077" fontSize="10">{money ? "donors" : "records"}</text>
      </svg>
      <figcaption className="min-w-48 flex-1 space-y-3 text-sm">
        {items.map((item, index) => (
          <div key={`${item.label}-${index}`} className="flex items-start gap-2">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} aria-hidden="true" />
            <span>{item.label}: <strong>{display(item.value, money)}</strong></span>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
