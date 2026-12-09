"use client";

import { useState } from "react";

export type PlotPoint = { label: string; value: number; display: string };

const WIDTH = 1000;
const HEIGHT = 280;
const LEFT = 56;
const RIGHT = 16;
const TOP = 16;
const BOTTOM = 20;
const COLOR = "#7139e2";

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

function niceMax(max: number, money: boolean) {
  const rough = max > 0 ? (max * 1.15) / 4 : 1;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.ceil(rough / magnitude) * magnitude;
  return (money ? step : Math.max(1, step)) * 4;
}

/** Dots joined by a line, one per item. No point labels: hover or focus a point to see its program and value. */
export default function LineDotPlot({ items, money = false, title }: { items: PlotPoint[]; money?: boolean; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  if (!items.length) return <p className="muted mt-6 text-sm">No recorded data for this selection yet.</p>;

  const axisMax = niceMax(Math.max(...items.map((item) => item.value)), money);
  const plotWidth = WIDTH - LEFT - RIGHT;
  const plotHeight = HEIGHT - TOP - BOTTOM;
  const step = plotWidth / items.length;
  const points = items.map((item, index) => ({
    ...item,
    x: LEFT + index * step + step / 2,
    y: TOP + plotHeight - (item.value / axisMax) * plotHeight,
  }));
  const current = active === null ? null : points[active];

  return (
    <figure className="plot mt-5" onMouseLeave={() => setActive(null)}>
      <div className="plot-frame">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${title}. Hover or focus a point for its value; all values are listed for screen readers.`} className="plot-svg">
          {[0, 1, 2, 3, 4].map((tick) => {
            const y = TOP + plotHeight - (tick * plotHeight) / 4;
            return (
              <g key={tick}>
                <line x1={LEFT} y1={y} x2={WIDTH - RIGHT} y2={y} stroke="#eceef3" />
                <text x={LEFT - 10} y={y + 4} textAnchor="end" fill="#9ca3af" fontSize="12">
                  {money ? "₹" : ""}{compact.format((axisMax * tick) / 4)}
                </text>
              </g>
            );
          })}
          {current && <line x1={current.x} y1={TOP} x2={current.x} y2={TOP + plotHeight} stroke="#c9b8f5" strokeDasharray="4 4" />}
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={COLOR} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((point, index) => (
            <circle key={`${point.label}-${index}`} cx={point.x} cy={point.y} r={active === index ? 7 : 4.5}
              fill={COLOR} stroke="#fff" strokeWidth="2" />
          ))}
          {/* Hit areas: a full-height column per point, wider than the dot itself. */}
          {points.map((point, index) => (
            <rect key={`hit-${point.label}-${index}`} x={point.x - step / 2} y={TOP} width={step} height={plotHeight + BOTTOM}
              fill="transparent" tabIndex={0} role="button" aria-label={`${point.label}: ${point.display}`}
              onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)}
              className="plot-hit" />
          ))}
        </svg>
        {current && (
          <div
            className="plot-tooltip"
            role="status"
            style={{
              left: `${(current.x / WIDTH) * 100}%`,
              top: `${(current.y / HEIGHT) * 100}%`,
              transform: `translate(${current.x > WIDTH * 0.75 ? "-100%" : current.x < WIDTH * 0.25 ? "0" : "-50%"}, calc(-100% - 12px))`,
            }}
          >
            <span className="plot-tooltip-label">{current.label}</span>
            <span className="plot-tooltip-value">{current.display}</span>
          </div>
        )}
      </div>
      <ul className="sr-only">
        {items.map((item, index) => <li key={`${item.label}-${index}`}>{item.label}: {item.display}</li>)}
      </ul>
    </figure>
  );
}
