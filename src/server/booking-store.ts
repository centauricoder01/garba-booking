/**
 * Writes a booking and everything that belongs to it in one atomic batch:
 * the booking, its people, its receipt lines and its door-list rows.
 */
import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { admissions, attendees, bookingLines, bookings } from "@/lib/db/schema";
import type { BookingInput } from "@/lib/booking/schema";
import type { Quote } from "@/lib/pricing/engine";
import { ageGroupFor } from "@/lib/pricing/prices";

// No 0/O, 1/I/L: easy to read out loud at the door.
const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function newReference(): string {
  const code = Array.from({ length: 6 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join("");
  return `GRB-${code}`;
}

type SaveBookingArgs = {
  booking: BookingInput;
  quote: Quote;
  cashierId: string;
};

export async function savePendingBooking({ booking, quote, cashierId }: SaveBookingArgs) {
  const bookingId = randomUUID();
  const attendeeIds = booking.attendees.map(() => randomUUID());
  // The schema has already checked this is a real person aged 18+.
  const payer = booking.attendees[booking.payer.index];

  // A reference clash is about 1 in 800 million, but retry instead of failing the sale.
  for (let attempt = 1; ; attempt++) {
    const reference = newReference();
    try {
      await db.batch([
        db.insert(bookings).values({
          id: bookingId,
          reference,
          status: "pending",
          payerName: payer.name,
          payerPhone: booking.payer.phone,
          payerEmail: booking.payer.email || null,
          payerAge: payer.age,
          dandiyaPairs: booking.dandiyaPairs,
          listPriceCents: quote.listPriceCents,
          totalCents: quote.totalCents,
          createdBy: cashierId,
        }),
        db.insert(attendees).values(
          booking.attendees.map((person, index) => ({
            id: attendeeIds[index],
            bookingId,
            position: index,
            name: person.name,
            age: person.age,
            ageGroup: ageGroupFor(person.age),
            days: person.days,
          })),
        ),
        db.insert(bookingLines).values(
          quote.lines.map((line, index) => ({ id: randomUUID(), bookingId, position: index, ...line })),
        ),
        ...(quote.admissions.length > 0
          ? [
              db.insert(admissions).values(
                quote.admissions.map((admission) => ({
                  id: randomUUID(),
                  bookingId,
                  attendeeId: attendeeIds[admission.attendeeIndex],
                  day: admission.day,
                  pass: admission.pass,
                })),
              ),
            ]
          : []),
      ]);
      return { bookingId, reference };
    } catch (error) {
      if (attempt < 3 && isUniqueViolation(error)) continue;
      throw error;
    }
  }
}

function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: string; cause?: { code?: string } })?.cause?.code ?? (error as { code?: string })?.code;
  return code === "23505";
}
