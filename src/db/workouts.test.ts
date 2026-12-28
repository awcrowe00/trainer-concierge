import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { parseWorkouts } from "../domain/parse-workouts";
import { openDb } from "./client";
import { clients, imports, trainers, workoutEntries } from "./schema";
import { seedSampleData } from "./seed";
import { loadWorkouts } from "./workouts";

it("reads back the sample workouts unchanged, and seeds only once", async () => {
  const db = await openDb();
  await seedSampleData(db);
  await seedSampleData(db);
  const all = await db.select().from(trainers);
  expect(all).toHaveLength(1);

  const { entries } = parseWorkouts(await readFile("data/sample-workouts.csv", "utf8"));
  const loaded = await loadWorkouts(db, all[0].id);
  const byRow = (a: { sourceRow: number }, b: { sourceRow: number }) => a.sourceRow - b.sourceRow;
  expect([...loaded].sort(byRow)).toEqual([...entries].sort(byRow));

  // Another trainer's workouts must never appear.
  const [other] = await db.insert(trainers).values({ name: "Other", email: "other@example.com" }).returning();
  const [client] = await db.insert(clients).values({ trainerId: other.id, name: "Kim" }).returning();
  const [upload] = await db.insert(imports).values({ trainerId: other.id, fileName: "o.csv" }).returning();
  await db.insert(workoutEntries).values({
    importId: upload.id, clientId: client.id, sourceRow: 2, performedOn: "2026-11-01",
    exercise: "Squat", sets: 1, reps: 5, weight: "62.5", unit: "kg",
  });
  expect(await loadWorkouts(db, all[0].id)).toHaveLength(entries.length);
  expect(await loadWorkouts(db, other.id)).toMatchObject([{ client: "Kim", weight: 62.5, unit: "kg" }]);
  await db.$client.close();
}, 30_000);
