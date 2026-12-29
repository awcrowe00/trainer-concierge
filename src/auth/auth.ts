import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { type Db, getDb } from "../db/client";
import * as schema from "../db/schema";

const SETTINGS = ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] as const;

/** The settings from .env.local that are still empty. The README explains how to fill them in. */
export const missingSettings = () => SETTINGS.filter((name) => !process.env[name]);

export function createAuth(db: Db) {
  const missing = missingSettings();
  if (missing.length > 0) throw new Error(`Sign-in isn't set up. Missing: ${missing.join(", ")}`);

  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: "pg", schema, usePlural: true }),
    advanced: { database: { generateId: "uuid" } },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        prompt: "select_account", // let people with several Google accounts choose
      },
    },
    account: { encryptOAuthTokens: true },
    telemetry: { enabled: false },
    plugins: [nextCookies()], // must stay last: lets server actions set the sign-in cookie
  });
}

export type Auth = ReturnType<typeof createAuth>;

let shared: Promise<Auth> | undefined;

export function getAuth(): Promise<Auth> {
  shared ??= getDb()
    .then(createAuth)
    .catch((error) => {
      shared = undefined; // let the next request try again
      throw error;
    });
  return shared;
}
