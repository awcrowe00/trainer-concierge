import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseWorkouts } from "@/domain/parse-workouts";

/** Stands in for the database. Next milestone: read the trainer's rows from Postgres. */
export async function loadSavedWorkouts() {
  const csv = await readFile(path.join(process.cwd(), "data/sample-workouts.csv"), "utf8");
  return parseWorkouts(csv);
}
