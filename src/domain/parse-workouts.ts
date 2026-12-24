import Papa from "papaparse";
import { z } from "zod";

/** One spreadsheet row: e.g. 3 sets of 10 squats at 135 lb. */
export type WorkoutEntry = {
  sourceRow: number; // line in the spreadsheet, so errors can point the trainer to it
  date: string; // YYYY-MM-DD. A calendar day, not an instant, so no time zone.
  client: string;
  exercise: string;
  sets: number;
  reps: number;
  weight: number | null; // null = bodyweight
  unit: "lb" | "kg";
};

export type RowError = { sourceRow: number; message: string };

const positiveInt = (name: string, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${name} must be a whole number`)
    .transform(Number)
    .refine((n) => n > 0 && n <= max, `${name} must be between 1 and ${max}`);

const rowSchema = z.object({
  date: z.string().trim().pipe(z.iso.date("date must be a real date like 2026-11-03")),
  client: z.string().trim().min(1, "client is required"),
  exercise: z.string().trim().min(1, "exercise is required"),
  sets: positiveInt("sets", 50),
  reps: positiveInt("reps", 500),
  weight: z
    .string()
    .trim()
    .regex(/^(\d+(\.\d+)?)?$/, "weight must be a number, or blank for bodyweight")
    .transform((s) => (s === "" ? null : Number(s)))
    .refine((n) => n === null || n <= 2000, "weight looks too large"),
  unit: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(["lb", "kg"], "unit must be lb or kg")),
});

const REQUIRED = Object.keys(rowSchema.shape);

/** Keeps good rows and reports bad ones; one typo shouldn't block a whole import. */
export function parseWorkouts(csv: string): { entries: WorkoutEntry[]; errors: RowError[] } {
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const missing = REQUIRED.filter((c) => !parsed.meta.fields?.includes(c));
  if (missing.length > 0) {
    return { entries: [], errors: [{ sourceRow: 1, message: `Missing columns: ${missing.join(", ")}` }] };
  }

  const entries: WorkoutEntry[] = [];
  const errors: RowError[] = [];
  parsed.data.forEach((raw, i) => {
    const sourceRow = i + 2; // spreadsheets count from 1, and row 1 is the header
    if (REQUIRED.every((c) => !raw[c]?.trim())) return; // blank line
    const result = rowSchema.safeParse(raw);
    if (result.success) entries.push({ sourceRow, ...result.data });
    else errors.push({ sourceRow, message: result.error.issues.map((x) => x.message).join("; ") });
  });
  return { entries, errors };
}
