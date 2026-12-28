import { connection } from "next/server";
import { getDb } from "@/db/client";
import { trainers } from "@/db/schema";
import { loadWorkouts } from "@/db/workouts";
import type { WorkoutEntry } from "@/domain/parse-workouts";

/** The database and the only trainer in it. Once there's sign-in, use the signed-in trainer. */
export async function currentTrainer() {
  await connection(); // wait for a real visit, so `next build` never opens the database
  const db = await getDb();
  const [trainer] = await db.select({ id: trainers.id }).from(trainers).limit(1);
  if (!trainer) throw new Error("The database has no trainer.");
  return { db, trainerId: trainer.id };
}

export async function loadSavedWorkouts(): Promise<WorkoutEntry[]> {
  const { db, trainerId } = await currentTrainer();
  return loadWorkouts(db, trainerId);
}
