import { describe, expect, it } from "vitest";
import type { WorkoutEntry } from "./parse-workouts";
import { planImport } from "./plan-import";

// Only the client and date matter here, so the other fields are filled in for you.
const row = (client: string, date: string): WorkoutEntry =>
  Object.freeze({ sourceRow: 2, client, date, exercise: "Squat", sets: 3, reps: 10, weight: 100, unit: "lb" as const });

const rows = (...list: WorkoutEntry[]): readonly WorkoutEntry[] => Object.freeze(list);

// Delete ".skip" when you start.
describe("planImport", () => {
  it("adds every row when nothing is saved yet", () => {
    const incoming = rows(row("Maya", "2026-11-03"), row("Sam", "2026-11-04"));
    expect(planImport([], incoming)).toEqual({ toRemove: [], toAdd: incoming, missingClients: [] });
  });

  it("replaces a client's saved rows, including on the first and last dates", () => {
    const saved = rows(row("Maya", "2026-11-01"), row("Maya", "2026-11-15"), row("Maya", "2026-11-30"));
    const incoming = rows(row("Maya", "2026-11-30"), row("Maya", "2026-11-01")); // out of order on purpose
    const plan = planImport(saved, incoming);
    expect(plan.toRemove).toEqual(saved);
    expect(plan.toAdd).toEqual(incoming);
  });

  it("leaves rows outside the file's dates alone", () => {
    const saved = rows(row("Maya", "2026-10-31"), row("Maya", "2026-12-01"), row("Sam", "2026-10-31"));
    const incoming = rows(row("Maya", "2026-11-01"), row("Maya", "2026-11-30"));
    const plan = planImport(saved, incoming);
    expect(plan.toRemove).toEqual([]);
    expect(plan.missingClients).toEqual([]);
  });

  it("keeps and lists clients who aren't in the file, once each and in order", () => {
    const saved = rows(
      row("Sam", "2026-11-05"),
      row("Alex", "2026-11-06"),
      row("Sam", "2026-11-07"),
      row("Maya", "2026-11-08"),
    );
    const incoming = rows(row("Maya", "2026-11-01"), row("Maya", "2026-11-30"));
    const plan = planImport(saved, incoming);
    expect(plan.toRemove).toEqual([row("Maya", "2026-11-08")]);
    expect(plan.missingClients).toEqual(["Alex", "Sam"]);
  });

  it("ignores upper and lower case in names", () => {
    const saved = rows(row("maya chen", "2026-11-03"));
    const plan = planImport(saved, rows(row("Maya Chen", "2026-11-03")));
    expect(plan.toRemove).toEqual(saved);
    expect(plan.missingClients).toEqual([]);
  });

  it("changes nothing when the file has no rows", () => {
    const saved = rows(row("Maya", "2026-11-03"));
    expect(planImport(saved, [])).toEqual({ toRemove: [], toAdd: [], missingClients: [] });
  });
});
