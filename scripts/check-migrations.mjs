// Applies every migration to an in-memory Postgres, then checks the duplicate-import guard.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const pg = new PGlite();
await migrate(drizzle(pg), { migrationsFolder: "drizzle" });
const { rows } = await pg.query("insert into trainers (name, email) values ('T', 't@example.com') returning id");
const add = () =>
  pg.query("insert into imports (trainer_id, file_name, content_hash) values ($1, 'a.csv', 'abc')", [rows[0].id]);
await add();
const rejected = await add().then(() => false, (e) => e.code === "23505");
if (!rejected) throw new Error("Duplicate import was accepted");
console.log("Migrations apply, and duplicate imports are rejected.");
await pg.close();
