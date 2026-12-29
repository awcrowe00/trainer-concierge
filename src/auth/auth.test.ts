import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { type Db, openDb } from "../db/client";
import { accounts, trainers, users } from "../db/schema";
import { seedSampleData } from "../db/seed";
import { type Auth, createAuth } from "./auth";
import { trainerIdFor } from "./trainer";

const BASE = "http://localhost:3000";
let db: Db;
let auth: Auth;

beforeAll(async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-that-is-at-least-32-characters");
  vi.stubEnv("BETTER_AUTH_URL", BASE);
  vi.stubEnv("GOOGLE_CLIENT_ID", "test-client");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret");
  db = await openDb();
  await seedSampleData(db);
  auth = createAuth(db);
}, 30_000);
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => {
  vi.unstubAllEnvs();
  await db.$client.close();
});

const cookiesFrom = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

// Goes through the whole sign-in, with a pretend Google that says who the person is.
async function signIn(person: { sub: string; name: string; email: string }) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const claims = { ...person, email_verified: true, iss: "https://accounts.google.com", aud: "test-client" };
  const idToken = `${encode({ alg: "RS256" })}.${encode(claims)}.signature`;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url !== "https://oauth2.googleapis.com/token") throw new Error(`Unexpected request to ${url}`);
    return Response.json({ access_token: "secret-token", id_token: idToken, token_type: "Bearer", expires_in: 3600 });
  });

  const start = await auth.handler(
    new Request(`${BASE}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ provider: "google", callbackURL: "/" }),
    }),
  );
  const google = new URL((await start.json()).url);
  expect(google.searchParams.get("redirect_uri")).toBe(`${BASE}/api/auth/callback/google`);

  const state = google.searchParams.get("state");
  const back = await auth.handler(
    new Request(`${BASE}/api/auth/callback/google?code=abc&state=${state}`, { headers: { cookie: cookiesFrom(start) } }),
  );
  const session = await auth.api.getSession({ headers: new Headers({ cookie: cookiesFrom(back) }) });
  return session!.user;
}

it("signs people in with Google and keeps their trainers separate", async () => {
  const ana = await signIn({ sub: "1", name: "Ana", email: "ana@example.com" });
  // Two pages loading at once must agree on one trainer.
  const [first, second] = await Promise.all([trainerIdFor(db, ana), trainerIdFor(db, ana)]);
  expect(second).toBe(first);
  expect(await db.select().from(trainers)).toMatchObject([{ id: first, name: "Ana", email: "ana@example.com" }]);

  const bo = await signIn({ sub: "2", name: "Bo", email: "bo@example.com" });
  expect(await trainerIdFor(db, bo)).not.toBe(first);

  // Coming back later finds the same user and trainer.
  const again = await signIn({ sub: "1", name: "Ana", email: "ana@example.com" });
  expect(again.id).toBe(ana.id);
  expect(await trainerIdFor(db, again)).toBe(first);
  expect(await db.select().from(users)).toHaveLength(2);
});

it("doesn't save Google tokens as plain text", async () => {
  await signIn({ sub: "3", name: "Cy", email: "cy@example.com" });
  const saved = await db.select().from(accounts);
  expect(saved.length).toBeGreaterThan(0);
  for (const account of saved) expect(account.accessToken).not.toContain("secret-token");
});

it("gives no session without a valid cookie", async () => {
  expect(await auth.api.getSession({ headers: new Headers() })).toBeNull();
  const forged = new Headers({ cookie: "better-auth.session_token=made-up.signature" });
  expect(await auth.api.getSession({ headers: forged })).toBeNull();
});
