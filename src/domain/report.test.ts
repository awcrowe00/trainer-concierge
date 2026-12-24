import { describe, expect, it } from "vitest";
import { buildMessage } from "./message";
import { addMonths, buildMonthlyReport, volumeLb } from "./monthly-report";
import { parseWorkouts } from "./parse-workouts";

const H = "date,client,exercise,sets,reps,weight,unit\n";
const parse = (rows: string) => parseWorkouts(H + rows);

describe("parseWorkouts", () => {
  it("reads a valid row, and treats a blank weight as bodyweight", () => {
    const { entries, errors } = parse("2026-11-03,Maya Chen,Squat,3,10,135,LB\n2026-11-03,Maya Chen,Push-up,3,15,,lb");
    expect(errors).toEqual([]);
    expect(entries[0]).toMatchObject({ sourceRow: 2, sets: 3, reps: 10, weight: 135, unit: "lb" });
    expect(entries[1].weight).toBeNull();
  });
  it("keeps good rows and reports bad ones by spreadsheet row", () => {
    const { entries, errors } = parse(
      "2026-02-30,A,Squat,3,10,135,lb\n\n2026-11-03,A,Squat,3,ten,135,lb\n2026-11-03,A,Squat,3,10,135,lb",
    );
    expect(entries.map((e) => e.sourceRow)).toEqual([5]);
    expect(errors.map((e) => e.sourceRow)).toEqual([2, 4]);
  });
  it("names missing columns", () => {
    expect(parseWorkouts("date,client\n").errors[0].message).toContain("exercise");
  });
});

describe("buildMonthlyReport", () => {
  it("computes volume, converting kg", () => {
    expect(volumeLb({ sets: 3, reps: 10, weight: 135, unit: "lb" })).toBe(4050);
    expect(volumeLb({ sets: 1, reps: 10, weight: 100, unit: "kg" })).toBeCloseTo(2204.62, 1);
  });
  it("crosses year boundaries", () => {
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
  });
  it("counts days once, ignores other clients, and compares months", () => {
    const { entries } = parse(
      "2026-10-31,A,Squat,1,10,100,lb\n2026-11-01,A,Squat,1,10,100,lb\n2026-11-01,a,Bench,1,5,100,lb\n2026-11-02,B,Squat,1,10,500,lb",
    );
    const r = buildMonthlyReport(entries, "A", "2026-11", 3);
    expect(r).toMatchObject({ totalLb: 1500, trainingDays: 1, changePct: 50 });
    expect(r.history.map((h) => h.totalLb)).toEqual([0, 1000, 1500]);
  });
  it("has no percentage without a previous month", () => {
    const { entries } = parse("2026-11-01,A,Squat,1,10,100,lb");
    expect(buildMonthlyReport(entries, "A", "2026-11").changePct).toBeNull();
  });
});

describe("buildMessage", () => {
  const msg = (rows: string) => buildMessage(buildMonthlyReport(parse(rows).entries, "Al B", "2026-11"), null);
  it("doesn't text the client about a drop", () => {
    expect(msg("2026-10-01,Al B,Squat,1,10,200,lb\n2026-11-01,Al B,Squat,1,10,100,lb")).toBe(
      "Hi Al! You moved 1,000 lb in November.",
    );
  });
  it("handles bodyweight-only and empty months", () => {
    expect(msg("2026-11-01,Al B,Push-up,3,10,,lb")).toContain("30 bodyweight reps");
    expect(msg("")).toContain("No workouts logged");
  });
});
