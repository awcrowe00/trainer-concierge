"use server";

import { revalidatePath } from "next/cache";
import { planFingerprint, saveImport } from "@/db/save-import";
import { loadWorkouts } from "@/db/workouts";
import { type RowError, parseWorkouts } from "@/domain/parse-workouts";
import { type ImportPlan, planImport } from "@/domain/plan-import";
import { findTrainer } from "../session";

export type Preview = {
  fileName: string;
  from: string; // YYYY-MM-DD; empty when the file has no valid rows
  to: string;
  clients: { name: string; removed: number; added: number }[];
  missingClients: string[];
  errors: RowError[];
  fingerprint: string; // identifies exactly what the trainer is approving
};
export type PreviewResult = { error: string } | { preview: Preview };
export type ConfirmResult = PreviewResult | { savedRows: number };

// Actions can be called directly, without the page, so each one checks the sign-in itself.
const SIGNED_OUT = { error: "You're signed out. Reload the page to sign in again." };

/** Reads the uploaded file and describes what it would change. Saves nothing. */
export async function previewUpload(formData: FormData): Promise<PreviewResult> {
  const trainer = await findTrainer();
  if (!trainer) return SIGNED_OUT;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file that isn't empty." };

  const { entries, errors } = parseWorkouts(await file.text());
  const plan = planImport(await loadWorkouts(trainer.db, trainer.trainerId), entries);
  return { preview: describePlan(file.name, plan, errors) };
}

/** Saves the file if its preview is still accurate. If not, saves nothing and returns a new preview. */
export async function confirmUpload(formData: FormData): Promise<ConfirmResult> {
  const trainer = await findTrainer();
  if (!trainer) return SIGNED_OUT;

  const file = formData.get("file");
  const approved = formData.get("fingerprint");
  if (!(file instanceof File) || typeof approved !== "string") return { error: "Choose the file again." };

  const { entries, errors } = parseWorkouts(await file.text());
  const { db, trainerId } = trainer;
  const { saved, plan } = await saveImport(db, { trainerId, fileName: file.name, entries, approved });
  if (!saved) return { preview: describePlan(file.name, plan, errors) };

  revalidatePath("/"); // so the reports page shows the new workouts
  return { savedRows: entries.length };
}

function describePlan(fileName: string, plan: ImportPlan, errors: RowError[]): Preview {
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
    fileName,
    from: dates[0] ?? "",
    to: dates.at(-1) ?? "",
    clients: [...clients.values()].sort((a, b) => a.name.localeCompare(b.name)),
    missingClients: plan.missingClients,
    errors,
    fingerprint: planFingerprint(plan),
  };
}
