import { and, eq, isNull } from "drizzle-orm";
import type { Db } from "../db/client";
import { trainers } from "../db/schema";
import { SAMPLE_EMAIL } from "../db/seed";

type User = { id: string; name: string; email: string };

/**
 * Finds the trainer who belongs to a signed-in user, or creates one on their first visit.
 * In a local database, the first person to sign in takes over the sample trainer and its data.
 */
export async function trainerIdFor(db: Db, user: User): Promise<string> {
  const find = () => db.select({ id: trainers.id }).from(trainers).where(eq(trainers.userId, user.id));
  const [existing] = await find();
  if (existing) return existing.id;

  const details = { userId: user.id, name: user.name, email: user.email };
  const [claimed] = await db
    .update(trainers)
    .set(details)
    .where(and(eq(trainers.email, SAMPLE_EMAIL), isNull(trainers.userId)))
    .returning({ id: trainers.id });
  if (claimed) return claimed.id;

  // Two pages loading at once could both get here. The second insert does nothing.
  await db.insert(trainers).values(details).onConflictDoNothing();
  const [created] = await find();
  if (!created) throw new Error("Another trainer already uses this email address.");
  return created.id;
}
