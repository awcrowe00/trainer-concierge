import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseWorkouts } from "../domain/parse-workouts";
import type { Db } from "./client";
import { clients, imports, trainers, workoutEntries } from "./schema";

export const SAMPLE_EMAIL = "trainer@example.com";

/** Fills an empty database with one made-up trainer and the sample workouts. */
export async function seedSampleData(db: Db): Promise<void> {
  const existing = await db.select({ id: trainers.id }).from(trainers).limit(1);
  if (existing.length > 0) return;

  const fileName = "sample-workouts.csv";
  const { entries } = parseWorkouts(await readFile(path.join(process.cwd(), "data", fileName), "utf8"));

  await db.transaction(async (tx) => {
    const [trainer] = await tx
      .insert(trainers)
      .values({ name: "Sample Trainer", email: SAMPLE_EMAIL })
      .returning();
    const [upload] = await tx.insert(imports).values({ trainerId: trainer.id, fileName }).returning();

    const names = [...new Set(entries.map((e) => e.client))];
    const saved = await tx
      .insert(clients)
      .values(names.map((name) => ({ trainerId: trainer.id, name })))
      .returning();
    const clientIds = new Map(saved.map((c) => [c.name, c.id])); // name -> ID, to save workouts

    await tx.insert(workoutEntries).values(
      entries.map((e) => ({
        importId: upload.id,
        clientId: clientIds.get(e.client)!,
        sourceRow: e.sourceRow,
        performedOn: e.date,
        exercise: e.exercise,
        sets: e.sets,
        reps: e.reps,
        weight: e.weight === null ? null : String(e.weight),
        unit: e.unit,
      })),
    );
  });
}
