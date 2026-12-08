"use server";

/**
 * Counter actions: create a booking, cancel it, mark it paid.
 *
 * The browser shows a live total, but the price charged is always worked out
 * again here, on the server, from the raw booking details.
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as z from "zod";
import { requireUser } from "@/lib/auth/current-user";
import { bookingSchema } from "@/lib/booking/schema";
import { db } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
import { FESTIVAL, isDayOpen } from "@/lib/festival";
import { formatDay } from "@/lib/format";
import { quoteBooking } from "@/lib/pricing/engine";
import { savePendingBooking } from "./booking-store";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const bookingId = z.uuid();

/** Step 1: save the booking as "awaiting payment" and return the amount to collect. */
export async function createPendingBooking(
  input: unknown,
): Promise<ActionResult<{ bookingId: string; reference: string; totalCents: number }>> {
  const cashier = await requireUser("cashier");

  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the booking details." };
  }
  const booking = parsed.data;

  const pastDay = booking.attendees.flatMap((person) => person.days).find((day) => !isDayOpen(day));
  if (pastDay) {
    return { ok: false, error: `${formatDay(pastDay)} has already passed. Remove it and try again.` };
  }

  const quote = quoteBooking({
    festivalDays: FESTIVAL.days,
    attendees: booking.attendees,
    dandiyaPairs: booking.dandiyaPairs,
  });
  if (quote.totalCents <= 0) {
    return { ok: false, error: "Nothing to pay: under-5s are free and need no booking." };
  }

  const { bookingId, reference } = await savePendingBooking({ booking, quote, cashierId: cashier.id });
  return { ok: true, data: { bookingId, reference, totalCents: quote.totalCents } };
}

/** Step 2a: the customer changed their mind at the payment screen. */
export async function cancelPendingBooking(id: string): Promise<ActionResult<null>> {
  await requireUser("cashier");
  if (!bookingId.safeParse(id).success) return { ok: false, error: "Unknown booking." };

  await db
    .update(bookings)
    .set({ status: "cancelled", cancelledAt: new Date() })
    .where(and(eq(bookings.id, id), eq(bookings.status, "pending")));

  return { ok: true, data: null };
}

/**
 * Step 2b: payment received. Safe to call twice (a double click or a retry
 * after a dropped connection): a booking that is already paid stays paid.
 */
export async function confirmPayment(id: string): Promise<ActionResult<{ reference: string }>> {
  await requireUser("cashier");
  if (!bookingId.safeParse(id).success) return { ok: false, error: "Unknown booking." };

  await db
    .update(bookings)
    .set({ status: "paid", paidAt: new Date() })
    .where(and(eq(bookings.id, id), eq(bookings.status, "pending")));

  const [booking] = await db
    .select({ reference: bookings.reference, status: bookings.status })
    .from(bookings)
    .where(eq(bookings.id, id))
    .limit(1);

  if (booking?.status !== "paid") {
    return { ok: false, error: "This booking was cancelled, so it can't be paid. Please book again." };
  }

  revalidatePath("/bookings");
  return { ok: true, data: { reference: booking.reference } };
}
