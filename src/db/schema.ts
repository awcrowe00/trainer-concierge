import { sql } from "drizzle-orm";
import { check, date, integer, numeric, pgEnum, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const weightUnit = pgEnum("weight_unit", ["lb", "kg"]);
export const reportStatus = pgEnum("report_status", ["draft", "approved", "sent", "failed"]);

export const trainers = pgTable("trainers", {
  id: id(),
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

export const imports = pgTable(
  "imports",
  {
    id: id(),
    trainerId: uuid("trainer_id").notNull().references(() => trainers.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    contentHash: text("content_hash").notNull(),
    createdAt: createdAt(),
  },
  // Uploading the identical file twice can't double a client's total.
  (t) => [unique("imports_trainer_hash").on(t.trainerId, t.contentHash)],
);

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
