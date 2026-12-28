import { asc, eq } from "drizzle-orm";
import type { WorkoutEntry } from "../domain/parse-workouts";
import type { Db } from "./client";
import { clients, workoutEntries } from "./schema";

/** A trainer's saved workouts, in the same shape parseWorkouts returns, oldest first. */
export async function loadWorkouts(db: Pick<Db, "select">, trainerId: string): Promise<WorkoutEntry[]> {
  const rows = await db
    .select({
      sourceRow: workoutEntries.sourceRow,
      date: workoutEntries.performedOn,
      client: clients.name,
      exercise: workoutEntries.exercise,
      sets: workoutEntries.sets,
      reps: workoutEntries.reps,
      weight: workoutEntries.weight,
      unit: workoutEntries.unit,
    })
    .from(workoutEntries)
    // Workouts store a client's ID. The join finds the matching client, which has the name.
    .innerJoin(clients, eq(workoutEntries.clientId, clients.id))
    .where(eq(clients.trainerId, trainerId))
    .orderBy(asc(workoutEntries.performedOn), asc(workoutEntries.sourceRow));

  // Postgres returns numeric columns as text, such as "135.00", to keep them exact.
  return rows.map((r) => ({ ...r, weight: r.weight === null ? null : Number(r.weight) }));
}
