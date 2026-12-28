import type { WorkoutEntry } from "./parse-workouts";

/** What an upload would change. Shown to the trainer to confirm before anything is saved. */
export type ImportPlan = {
  toRemove: WorkoutEntry[]; // saved rows the upload replaces
  toAdd: WorkoutEntry[]; // every row in the new file
  missingClients: string[]; // have saved rows in these dates, but aren't in the new file
};

/**
 * Work out what uploading a new file would change. Nothing is deleted here.
 *
 * Rules (each has a test in plan-import.test.ts):
 *  1. toAdd is every incoming row.
 *  2. The file covers its earliest date to its latest date, including both ends.
 *  3. toRemove is the saved rows inside those dates whose client is in the file.
 *  4. missingClients is the clients with saved rows inside those dates who aren't in the
 *     file. List each name once, in alphabetical order.
 *  5. Ignore upper and lower case when comparing names: "maya chen" is "Maya Chen".
 *  6. If the file has no rows, all three lists are empty.
 *  7. Don't modify `saved` or `incoming`.
 */
export function planImport(
  saved: readonly WorkoutEntry[],
  incoming: readonly WorkoutEntry[],
): ImportPlan {
  // If incoming is empty, return three empty lists
  if (incoming.length === 0){
    return { toRemove: [], toAdd: [], missingClients: [] };
  }
  // Find the file's earliest and latest dates
  const dates = incoming.map((e) => e.date);
  dates.sort();
  const earliest = dates[0];
  const latest = dates[dates.length - 1];

  // Collect the client names
  const names = new Set(incoming.map((e) => e.client.toLowerCase()));

  // Keep only the saved rows inside those dates
  const inRange = saved.filter((e) => e.date >= earliest && e.date <= latest);

  // Split those rows: clients in the file go to toRemove, and the names of the others go to missingClients.

  const toRemove = inRange.filter((e) => names.has(e.client.toLowerCase()));

  const missing = inRange.filter((e) => !names.has(e.client.toLowerCase()));

  const missingClients = [...new Set(missing.map((e) => e.client))].sort();



  return { toRemove, toAdd: [...incoming], missingClients };
}
