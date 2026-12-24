import type { Comparison } from "./comparison";
import type { MonthlyReport } from "./monthly-report";

export function monthName(month: string, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat("en-US", { month: style, timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}

export function buildMessage(r: MonthlyReport, comparison: Comparison | null): string {
  const name = r.client.split(" ")[0];
  const month = monthName(r.month);
  if (r.trainingDays === 0) return `Hi ${name}! No workouts logged in ${month}. Ready to get back to it?`;

  const parts: string[] = [];
  if (r.totalLb > 0) {
    parts.push(`Hi ${name}! You moved ${r.totalLb.toLocaleString("en-US")} lb in ${month}.`);
    if (comparison) {
      const { count, object } = comparison;
      parts.push(`That's as much as ${count} ${count === 1 ? object.singular : object.plural}!`);
    }
    // A drop is shown to the trainer, not texted to the client.
    if (r.changePct !== null && r.changePct > 0) parts.push(`Up ${r.changePct}% from last month.`);
  } else {
    parts.push(`Hi ${name}! You did ${r.bodyweightReps.toLocaleString("en-US")} bodyweight reps in ${month}.`);
  }
  return parts.join(" ");
}
