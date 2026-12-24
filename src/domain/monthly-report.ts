import type { WorkoutEntry } from "./parse-workouts";

const LB_PER_KG = 2.20462262;

export type MonthTotal = { month: string; totalLb: number };
export type MonthlyReport = {
  client: string;
  month: string; // YYYY-MM
  totalLb: number;
  trainingDays: number;
  bodyweightReps: number;
  changePct: number | null; // null when there is no previous month to compare with
  history: MonthTotal[]; // oldest first, ending with `month`
};

export function volumeLb(e: Pick<WorkoutEntry, "sets" | "reps" | "weight" | "unit">): number {
  if (e.weight === null) return 0;
  return e.sets * e.reps * e.weight * (e.unit === "kg" ? LB_PER_KG : 1);
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export function buildMonthlyReport(
  entries: WorkoutEntry[],
  client: string,
  month: string,
  historyMonths = 6,
): MonthlyReport {
  const mine = entries.filter((e) => e.client.toLowerCase() === client.toLowerCase());
  const inMonth = (m: string) => mine.filter((e) => e.date.startsWith(`${m}-`));
  // Round once, after summing, so rounding errors don't accumulate.
  const total = (m: string) => Math.round(inMonth(m).reduce((sum, e) => sum + volumeLb(e), 0));

  const current = inMonth(month);
  const totalLb = total(month);
  const previous = total(addMonths(month, -1));

  return {
    client,
    month,
    totalLb,
    trainingDays: new Set(current.map((e) => e.date)).size,
    bodyweightReps: current
      .filter((e) => e.weight === null)
      .reduce((sum, e) => sum + e.sets * e.reps, 0),
    changePct: previous > 0 ? Math.round(((totalLb - previous) / previous) * 100) : null,
    history: Array.from({ length: historyMonths }, (_, i) => {
      const m = addMonths(month, i - historyMonths + 1);
      return { month: m, totalLb: total(m) };
    }),
  };
}
