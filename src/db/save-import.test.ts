import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { WorkoutEntry } from "../domain/parse-workouts";
import { planImport } from "../domain/plan-import";
import { type Db, openDb } from "./client";
import { planFingerprint, saveImport } from "./save-import";
import { clients, imports, trainers } from "./schema";
import { loadWorkouts } from "./workouts";

let db: Db;
let trainerId: string;
beforeAll(async () => {
  db = await openDb();
}, 30_000);
afterAll(() => db.$client.close());
beforeEach(async () => {
  await db.delete(trainers); // also deletes their clients, imports and workouts
  const [trainer] = await db.insert(trainers).values({ name: "T", email: "t@example.com" }).returning();
  trainerId = trainer.id;
});

// Each row is a client and a date; the row number is filled in from its position.
const file = (...rows: [client: string, date: string][]): WorkoutEntry[] =>
  rows.map(([client, date], i) => ({
    sourceRow: i + 2, client, date, exercise: "Squat", sets: 3, reps: 10, weight: 62.5, unit: "kg",
  }));
const preview = async (entries: WorkoutEntry[]) =>
  planFingerprint(planImport(await loadWorkouts(db, trainerId), entries));
const save = (entries: WorkoutEntry[], approved: string) =>
  saveImport(db, { trainerId, fileName: "a.csv", entries, approved });
const upload = async (entries: WorkoutEntry[]) => save(entries, await preview(entries));
const savedRows = async () => (await loadWorkouts(db, trainerId)).map((e) => `${e.client} ${e.date}`).sort();

describe("saveImport", () => {
  it("replaces only the file's clients and dates, matching names in any case", async () => {
    await upload(file(["Maya", "2026-10-31"], ["Maya", "2026-11-01"], ["Maya", "2026-11-15"], ["Sam", "2026-11-15"]));
    const result = await upload(file(["maya", "2026-11-01"], ["maya", "2026-11-30"], ["Kim", "2026-11-02"]));
    expect(result.saved).toBe(true);
    expect(await savedRows()).toEqual([
      "Kim 2026-11-02", "Maya 2026-10-31", "Maya 2026-11-01", "Maya 2026-11-30", "Sam 2026-11-15",
    ]);
    expect(await db.select().from(clients)).toHaveLength(3);
  });

  it("doesn't double anything when the same file is uploaded again", async () => {
    const entries = file(["Maya", "2026-11-01"], ["Maya", "2026-11-01"]);
    await upload(entries);
    await upload(entries);
    expect(await loadWorkouts(db, trainerId)).toEqual(entries);
  });

  it("saves nothing when the preview is out of date, even if the counts match", async () => {
    await upload(file(["Maya", "2026-11-01"], ["Maya", "2026-11-10"]));
    const mine = file(["Maya", "2026-11-01"], ["Maya", "2026-11-30"]);
    const approved = await preview(mine);
    await upload(file(["Maya", "2026-11-01"], ["Maya", "2026-11-20"])); // another tab saves first
    const before = await savedRows();

    const result = await save(mine, approved);
    expect(result.saved).toBe(false);
    expect(await savedRows()).toEqual(before);
    expect(await db.select().from(imports)).toHaveLength(2);

    // Approving the new preview then works.
    expect((await save(mine, planFingerprint(result.plan))).saved).toBe(true);
  });

  it("lets only one of two simultaneous confirms save", async () => {
    await upload(file(["Maya", "2026-11-05"]));
    const a = file(["Maya", "2026-11-01"], ["Maya", "2026-11-30"]);
    const b = file(["Maya", "2026-11-02"], ["Maya", "2026-11-29"]);
    const [approvedA, approvedB] = [await preview(a), await preview(b)];
    const results = await Promise.all([save(a, approvedA), save(b, approvedB)]);
    expect(results.filter((r) => r.saved)).toHaveLength(1);
    expect(await savedRows()).toHaveLength(2);
  });

  it("keeps the old rows if saving fails partway", async () => {
    await upload(file(["Maya", "2026-11-01"]));
    const broken = file(["Maya", "2026-11-01"], ["Kim", "2026-11-02"]).map((e) => ({ ...e, sets: 0 }));
    await expect(upload(broken)).rejects.toThrow();
    expect(await savedRows()).toEqual(["Maya 2026-11-01"]);
    expect(await db.select().from(clients)).toHaveLength(1);
  });

  it("saves files too large for a single statement", async () => {
    const rows = Array.from({ length: 8_000 }, (): [string, string] => ["Maya", "2026-11-01"]);
    await upload(file(...rows));
    expect(await savedRows()).toHaveLength(8_000);
  }, 30_000);

  it("refuses a file with no valid rows", async () => {
    expect((await upload([])).saved).toBe(false);
    expect(await db.select().from(imports)).toHaveLength(0);
  });
});
