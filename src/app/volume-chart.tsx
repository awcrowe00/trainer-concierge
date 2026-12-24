import { monthName } from "@/domain/message";
import type { MonthTotal } from "@/domain/monthly-report";

/** Bars plus printed values, so nothing depends on hover or color. */
export function VolumeChart({ history }: { history: MonthTotal[] }) {
  const max = Math.max(...history.map((h) => h.totalLb), 1);
  return (
    <figure className="chart">
      <figcaption>Pounds moved per month</figcaption>
      <ol>
        {history.map((h) => (
          <li key={h.month} title={`${monthName(h.month)}: ${h.totalLb.toLocaleString("en-US")} lb`}>
            <span className="value">{(h.totalLb / 1000).toFixed(1)}k</span>
            <span className="bar" style={{ height: `${(h.totalLb / max) * 120}px` }} />
            <span className="label">{monthName(h.month, "short")}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
