/**
 * Read-only database queries used by pages. Every caller is a page that has
 * already checked the user is signed in with the right role.
 */
import "server-only";
import { and, asc, count, desc, eq, ilike, or, sql, sum, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { admissions, attendees, bookingLines, bookings, users, type BookingStatus } from "@/lib/db/schema";

/** A booking with everything needed for a receipt. */
export async function getBookingByReference(reference: string) {
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.reference, reference.toUpperCase()),
    with: {
      cashier: { columns: { name: true } },
      attendees: { orderBy: asc(attendees.position) },
      lines: { orderBy: asc(bookingLines.position) },
      admissions: { orderBy: asc(admissions.day) },
    },
  });
  return booking ?? null;
}

export type BookingDetails = NonNullable<Awaited<ReturnType<typeof getBookingByReference>>>;

const bookingListColumns = {
  id: bookings.id,
  reference: bookings.reference,
  status: bookings.status,
  payerName: bookings.payerName,
  payerPhone: bookings.payerPhone,
  totalCents: bookings.totalCents,
  createdAt: bookings.createdAt,
  paidAt: bookings.paidAt,
  cashierName: users.name,
  people: sql<number>`(select count(*)::int from ${attendees} where ${attendees.bookingId} = ${bookings.id})`,
};

export async function listBookings({ search, status, cashierId, limit = 100 }: {
  search?: string;
  status?: BookingStatus;
  cashierId?: string;
  limit?: number;
}) {
  const filters: (SQL | undefined)[] = [
    status ? eq(bookings.status, status) : undefined,
    cashierId ? eq(bookings.createdBy, cashierId) : undefined,
  ];
  const term = search?.trim();
  if (term) {
    const like = `%${term}%`;
    filters.push(or(ilike(bookings.reference, like), ilike(bookings.payerName, like), ilike(bookings.payerPhone, like)));
  }

  return db
    .select(bookingListColumns)
    .from(bookings)
    .innerJoin(users, eq(users.id, bookings.createdBy))
    .where(and(...filters))
    .orderBy(desc(bookings.createdAt))
    .limit(limit);
}

export type BookingListItem = Awaited<ReturnType<typeof listBookings>>[number];

/** Headline numbers for the admin dashboard. Only paid bookings count as sales. */
export async function getDashboardStats() {
  const paid = eq(bookings.status, "paid");

  const [[totals], [peopleRow], lineTotals, perDay, [pendingRow]] = await Promise.all([
    db
      .select({
        bookings: count(),
        revenueCents: sum(bookings.totalCents).mapWith(Number),
        dandiyaPairs: sum(bookings.dandiyaPairs).mapWith(Number),
      })
      .from(bookings)
      .where(paid),
    db
      .select({ people: count() })
      .from(attendees)
      .innerJoin(bookings, eq(bookings.id, attendees.bookingId))
      .where(paid),
    db
      .select({
        kind: bookingLines.kind,
        quantity: sum(bookingLines.quantity).mapWith(Number),
        totalCents: sum(bookingLines.totalCents).mapWith(Number),
      })
      .from(bookingLines)
      .innerJoin(bookings, eq(bookings.id, bookingLines.bookingId))
      .where(paid)
      .groupBy(bookingLines.kind),
    getAttendanceByDay(),
    db.select({ pending: count() }).from(bookings).where(eq(bookings.status, "pending")),
  ]);

  return {
    paidBookings: totals?.bookings ?? 0,
    revenueCents: totals?.revenueCents ?? 0,
    dandiyaPairs: totals?.dandiyaPairs ?? 0,
    people: peopleRow?.people ?? 0,
    pendingBookings: pendingRow?.pending ?? 0,
    lineTotals,
    perDay,
  };
}

/** Per night: how many guests may enter (paid bookings) and how many have checked in. */
export async function getAttendanceByDay() {
  return db
    .select({
      day: admissions.day,
      expected: count(),
      checkedIn: count(admissions.checkedInAt),
    })
    .from(admissions)
    .innerJoin(bookings, eq(bookings.id, admissions.bookingId))
    .where(eq(bookings.status, "paid"))
    .groupBy(admissions.day);
}

/** Everyone allowed in on one day, from paid bookings only. */
export async function getDoorList(day: string, search?: string) {
  const term = search?.trim();
  const like = term ? `%${term}%` : undefined;

  return db
    .select({
      admissionId: admissions.id,
      pass: admissions.pass,
      checkedInAt: admissions.checkedInAt,
      attendeeName: attendees.name,
      age: attendees.age,
      ageGroup: attendees.ageGroup,
      reference: bookings.reference,
      payerName: bookings.payerName,
      payerPhone: bookings.payerPhone,
      dandiyaPairs: bookings.dandiyaPairs,
    })
    .from(admissions)
    .innerJoin(attendees, eq(attendees.id, admissions.attendeeId))
    .innerJoin(bookings, eq(bookings.id, admissions.bookingId))
    .where(
      and(
        eq(admissions.day, day),
        eq(bookings.status, "paid"),
        like
          ? or(ilike(attendees.name, like), ilike(bookings.reference, like), ilike(bookings.payerName, like), ilike(bookings.payerPhone, like))
          : undefined,
      ),
    )
    .orderBy(asc(bookings.reference), asc(attendees.position));
}

export type DoorListRow = Awaited<ReturnType<typeof getDoorList>>[number];

export async function listStaff() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
      // A join (not a sub-query) so every column is written with its table name.
      bookingsTaken: sql<number>`count(${bookings.id})::int`,
    })
    .from(users)
    .leftJoin(bookings, and(eq(bookings.createdBy, users.id), eq(bookings.status, "paid")))
    .groupBy(users.id)
    .orderBy(asc(users.role), asc(users.name));
}
