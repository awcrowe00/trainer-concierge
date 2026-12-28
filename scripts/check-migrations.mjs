// Applies every migration to an in-memory Postgres, then checks the duplicate-report guard.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const pg = new PGlite();
await migrate(drizzle(pg), { migrationsFolder: "drizzle" });
const trainer = await pg.query("insert into trainers (name, email) values ('T', 't@example.com') returning id");
const client = await pg.query("insert into clients (trainer_id, name) values ($1, 'C') returning id", [
  trainer.rows[0].id,
]);
const add = () =>
  pg.query("insert into reports (client_id, month, body) values ($1, '2026-11-01', 'Hi')", [client.rows[0].id]);
await add();
const rejected = await add().then(() => false, (e) => e.code === "23505");
if (!rejected) throw new Error("Duplicate report was accepted");
console.log("Migrations apply, and duplicate reports are rejected.");
await pg.close();
