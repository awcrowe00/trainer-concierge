import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, numeric, pgEnum, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const weightUnit = pgEnum("weight_unit", ["lb", "kg"]);
export const reportStatus = pgEnum("report_status", ["draft", "approved", "sent", "failed"]);

// Sign-in tables. Better Auth reads and writes these; their columns are set by the library.
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// One row per signed-in browser.
export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("sessions_user").on(t.userId)],
);

// Connects a user to their Google account. The tokens are encrypted before they're saved.
export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"), // required by the library, unused with Google
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("accounts_user").on(t.userId), unique("accounts_provider").on(t.providerId, t.accountId)],
);

// Short-lived values that protect a sign-in while it's in progress.
export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verifications_identifier").on(t.identifier)],
);

export const trainers = pgTable("trainers", {
  id: id(),
  // The sign-in this trainer belongs to. Deleting a sign-in must never delete client data.
  userId: uuid("user_id").unique().references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  timeZone: text("time_zone").notNull().default("America/Los_Angeles"),
  createdAt: createdAt(),
});

export const clients = pgTable(
  "clients",
  {
    id: id(),
    trainerId: uuid("trainer_id").notNull().references(() => trainers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"), // E.164, e.g. +14155550100
    smsConsentAt: timestamp("sms_consent_at", { withTimezone: true }), // null = never text
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("clients_trainer_name").on(t.trainerId, sql`lower(${t.name})`)],
);

// The same file may be uploaded again: an upload replaces rows, so it can't double a total.
export const imports = pgTable("imports", {
  id: id(),
  trainerId: uuid("trainer_id").notNull().references(() => trainers.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  createdAt: createdAt(),
});

export const workoutEntries = pgTable(
  "workout_entries",
  {
    id: id(),
    importId: uuid("import_id").notNull().references(() => imports.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
    sourceRow: integer("source_row").notNull(),
    performedOn: date("performed_on").notNull(),
    exercise: text("exercise").notNull(),
    sets: integer("sets").notNull(),
    reps: integer("reps").notNull(),
    weight: numeric("weight", { precision: 7, scale: 2 }), // as entered; null = bodyweight
    unit: weightUnit("unit").notNull(),
  },
  (t) => [
    unique("entries_import_row").on(t.importId, t.sourceRow),
    check("entries_positive", sql`${t.sets} > 0 and ${t.reps} > 0 and (${t.weight} is null or ${t.weight} >= 0)`),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: id(),
    clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
    month: date("month").notNull(), // first day of the month
    body: text("body").notNull(), // the exact text the trainer approved
    status: reportStatus("status").notNull().default("draft"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  // One report per client per month, so a retried job can't create a second.
  (t) => [unique("reports_client_month").on(t.clientId, t.month)],
);
