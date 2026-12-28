import { connection } from "next/server";
import { getDb } from "@/db/client";
import { trainers } from "@/db/schema";
import { loadWorkouts } from "@/db/workouts";
import type { WorkoutEntry } from "@/domain/parse-workouts";

/** The saved workouts for the only trainer. Once there's sign-in, use the signed-in trainer. */
export async function loadSavedWorkouts(): Promise<WorkoutEntry[]> {
  await connection(); // wait for a real visit, so `next build` never opens the database
  const db = await getDb();
  const [trainer] = await db.select({ id: trainers.id }).from(trainers).limit(1);
  return trainer ? loadWorkouts(db, trainer.id) : [];
}
