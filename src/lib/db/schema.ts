import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["admin", "cashier"]);
export const bookingStatus = pgEnum("booking_status", ["pending", "paid", "cancelled"]);
export const ageGroup = pgEnum("age_group", ["adult", "child", "infant"]);
export const passType = pgEnum("pass_type", ["all_days", "day", "family", "free"]);
export const lineKind = pgEnum("line_kind", [
  "all_days_adult",
  "all_days_child",
  "family",
  "day_adult",
  "day_child",
  "dandiya",
]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Staff who can sign in: cashiers at the counter and admins. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

/** One booking = one payer paying for a family or group. */
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey(),
    reference: text("reference").notNull().unique(),
    status: bookingStatus("status").notNull().default("pending"),
    payerName: text("payer_name").notNull(),
    payerPhone: text("payer_phone").notNull(),
    payerEmail: text("payer_email"),
    payerAge: integer("payer_age").notNull(),
    dandiyaPairs: integer("dandiya_pairs").notNull().default(0),
    /** What the group would pay on plain day passes, before best-price passes. */
    listPriceCents: integer("list_price_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (table) => [index("bookings_status_idx").on(table.status), index("bookings_created_at_idx").on(table.createdAt)],
);

/** Every person in the group, including free under-5s, so the door knows who is coming. */
export const attendees = pgTable("attendees", {
  id: uuid("id").primaryKey(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  ageGroup: ageGroup("age_group").notNull(),
  /** The days this person said they will come. */
  days: date("days", { mode: "string" }).array().notNull(),
});

/** The receipt: what was charged, line by line. */
export const bookingLines = pgTable("booking_lines", {
  id: uuid("id").primaryKey(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  kind: lineKind("kind").notNull(),
  /** Set for passes that are valid on one day; null for all-days passes and sticks. */
  day: date("day", { mode: "string" }),
  quantity: integer("quantity").notNull(),
  unitCents: integer("unit_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
});

/** The door list: one row per person per day they may enter, with the pass that covers them. */
export const admissions = pgTable(
  "admissions",
  {
    id: uuid("id").primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    attendeeId: uuid("attendee_id")
      .notNull()
      .references(() => attendees.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    pass: passType("pass").notNull(),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    checkedInBy: uuid("checked_in_by").references(() => users.id),
  },
  (table) => [index("admissions_day_idx").on(table.day), index("admissions_booking_idx").on(table.bookingId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  cashier: one(users, { fields: [bookings.createdBy], references: [users.id] }),
  attendees: many(attendees),
  lines: many(bookingLines),
  admissions: many(admissions),
}));

export const attendeesRelations = relations(attendees, ({ one, many }) => ({
  booking: one(bookings, { fields: [attendees.bookingId], references: [bookings.id] }),
  admissions: many(admissions),
}));

export const bookingLinesRelations = relations(bookingLines, ({ one }) => ({
  booking: one(bookings, { fields: [bookingLines.bookingId], references: [bookings.id] }),
}));

export const admissionsRelations = relations(admissions, ({ one }) => ({
  booking: one(bookings, { fields: [admissions.bookingId], references: [bookings.id] }),
  attendee: one(attendees, { fields: [admissions.attendeeId], references: [attendees.id] }),
}));

export type User = typeof users.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type BookingStatus = (typeof bookingStatus.enumValues)[number];
export type PassType = (typeof passType.enumValues)[number];
export type LineKind = (typeof lineKind.enumValues)[number];
export type UserRole = (typeof userRole.enumValues)[number];
