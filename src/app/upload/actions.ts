"use server";

import { type RowError, parseWorkouts } from "@/domain/parse-workouts";
import { planImport } from "@/domain/plan-import";
import { loadSavedWorkouts } from "../saved-workouts";

export type Preview = {
  fileName: string;
  from: string; // YYYY-MM-DD; empty when the file has no valid rows
  to: string;
  clients: { name: string; removed: number; added: number }[];
  missingClients: string[];
  errors: RowError[];
};
export type PreviewState = { error: string } | { preview: Preview } | null;

/**
 * Reads the uploaded file and describes what it would change. Saves nothing.
 * Before this uses real client data, check here that the trainer is signed in.
 */
export async function previewUpload(formData: FormData): Promise<PreviewState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file that isn't empty." };

  const { entries, errors } = parseWorkouts(await file.text());
  const saved = await loadSavedWorkouts();
  const plan = planImport(saved.entries, entries);

  // Count per client, ignoring case, using the name as it's spelled in the new file.
  const clients = new Map<string, { name: string; removed: number; added: number }>();
  for (const e of plan.toAdd) {
    const key = e.client.toLowerCase();
    const counts = clients.get(key) ?? { name: e.client, removed: 0, added: 0 };
    counts.added++;
    clients.set(key, counts);
  }
  for (const e of plan.toRemove) {
    const counts = clients.get(e.client.toLowerCase());
    if (counts) counts.removed++;
  }

  const dates = plan.toAdd.map((e) => e.date).sort();
  return {
    preview: {
      fileName: file.name,
      from: dates[0] ?? "",
      to: dates.at(-1) ?? "",
      clients: [...clients.values()].sort((a, b) => a.name.localeCompare(b.name)),
      missingClients: plan.missingClients,
      errors,
    },
  };
}
