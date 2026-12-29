import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, missingSettings } from "@/auth/auth";
import { trainerIdFor } from "@/auth/trainer";
import { getDb } from "@/db/client";

/** The signed-in trainer, or null. Every page and action that touches client data starts here. */
export async function findTrainer() {
  const requestHeaders = await headers(); // also means `next build` never opens the database
  if (missingSettings().length > 0) return null;
  const session = await (await getAuth()).api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const db = await getDb();
  return { db, trainerId: await trainerIdFor(db, session.user), email: session.user.email };
}

/** For pages: sends visitors who aren't signed in to the sign-in page. */
export async function requireTrainer() {
  return (await findTrainer()) ?? redirect("/sign-in");
}
