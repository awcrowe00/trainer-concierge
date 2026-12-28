import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

/** Opens a database and applies any new migrations. With no folder, it lives in memory only. */
export async function openDb(folder?: string) {
  if (folder) await mkdir(folder, { recursive: true });
  const db = drizzle(new PGlite(folder), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db;
}

export type Db = Awaited<ReturnType<typeof openDb>>;

// PGlite allows one connection to a folder. `next dev` reloads this file when code changes,
// so the connection is kept on globalThis, which survives reloads.
const shared = globalThis as typeof globalThis & { trainerDb?: Promise<Db> };

/** The app's local development database, saved in .data/pglite. Swap for hosted Postgres to deploy. */
export function getDb(): Promise<Db> {
  shared.trainerDb ??= openDb(path.join(process.cwd(), ".data/pglite")).catch((error) => {
    shared.trainerDb = undefined; // let the next request try again
    throw error;
  });
  return shared.trainerDb;
}
