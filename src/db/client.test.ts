import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { openDb } from "./client";
import { trainers } from "./schema";

it("keeps saved rows after the database is closed and reopened", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "trainer-db-"));
  try {
    const first = await openDb(folder);
    await first.insert(trainers).values({ name: "Test Trainer", email: "trainer@example.com" });
    await first.$client.close();

    const second = await openDb(folder);
    const rows = await second.select().from(trainers);
    await second.$client.close();
    expect(rows.map((t) => t.name)).toEqual(["Test Trainer"]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}, 30_000);
