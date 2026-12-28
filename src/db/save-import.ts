import { createHash } from "node:crypto";
import { and, eq, gte, inArray, lte } from "drizzle-orm";
import type { WorkoutEntry } from "../domain/parse-workouts";
import { type ImportPlan, planImport } from "../domain/plan-import";
import type { Db } from "./client";
import { clients, imports, trainers, workoutEntries } from "./schema";
import { loadWorkouts } from "./workouts";

// Postgres limits how many values one statement can carry, so large files are saved in batches.
const BATCH_SIZE = 1000;

/** A short code that changes if any row in the plan does. Row order doesn't matter. */
export function planFingerprint(plan: ImportPlan): string {
  const rows = (entries: WorkoutEntry[]) =>
    entries
      .map((e) => JSON.stringify([e.sourceRow, e.date, e.client, e.exercise, e.sets, e.reps, e.weight, e.unit]))
      .sort();
  const content = JSON.stringify([rows(plan.toRemove), rows(plan.toAdd), plan.missingClients]);
  return createHash("sha256").update(content).digest("hex");
}

export type SaveResult = { saved: boolean; plan: ImportPlan };

/**
 * Replaces saved workouts with the uploaded ones, but only if the plan still matches the
 * fingerprint the trainer approved. Otherwise it saves nothing and returns the new plan.
 */
export async function saveImport(
  db: Db,
  upload: { trainerId: string; fileName: string; entries: WorkoutEntry[]; approved: string },
): Promise<SaveResult> {
  const { trainerId, fileName, entries, approved } = upload;

  // Everything in a transaction takes effect together. If any step fails, none of it does.
  return db.transaction(async (tx) => {
    // Lock the trainer's row, so a second upload waits here until this one finishes.
    await tx.select({ id: trainers.id }).from(trainers).where(eq(trainers.id, trainerId)).for("update");

    const plan = planImport(await loadWorkouts(tx, trainerId), entries);
    if (entries.length === 0 || planFingerprint(plan) !== approved) return { saved: false, plan };

    const [record] = await tx.insert(imports).values({ trainerId, fileName }).returning({ id: imports.id });

    // Find each client's ID by name, ignoring case, and create the ones who don't exist yet.
    const existing = await tx.select().from(clients).where(eq(clients.trainerId, trainerId));
    const clientIds = new Map(existing.map((c) => [c.name.toLowerCase(), c.id]));
    for (const { client } of entries) {
      const key = client.toLowerCase();
      if (clientIds.has(key)) continue;
      const [created] = await tx.insert(clients).values({ trainerId, name: client }).returning({ id: clients.id });
      clientIds.set(key, created.id);
    }
    const idFor = (e: WorkoutEntry) => clientIds.get(e.client.toLowerCase())!;

    // Delete before inserting, or this would also delete the new rows. Same rule as planImport.
    const dates = entries.map((e) => e.date).sort();
    await tx.delete(workoutEntries).where(
      and(
        inArray(workoutEntries.clientId, [...new Set(entries.map(idFor))]),
        gte(workoutEntries.performedOn, dates[0]),
        lte(workoutEntries.performedOn, dates[dates.length - 1]),
      ),
    );

    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      await tx.insert(workoutEntries).values(
        entries.slice(i, i + BATCH_SIZE).map((e) => ({
          importId: record.id,
          clientId: idFor(e),
          sourceRow: e.sourceRow,
          performedOn: e.date,
          exercise: e.exercise,
          sets: e.sets,
          reps: e.reps,
          weight: e.weight === null ? null : String(e.weight),
          unit: e.unit,
        })),
      );
    }
    return { saved: true, plan };
  });
}
