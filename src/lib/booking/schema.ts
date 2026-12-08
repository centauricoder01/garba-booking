/**
 * The rules a booking must follow. Shared by the browser (to show errors as
 * the cashier types) and the server (which re-checks everything before
 * charging, because the browser can never be trusted).
 *
 * The payer is always one of the people in the booking, picked by position,
 * and must be 18 or older.
 */
import * as z from "zod";
import { FESTIVAL, MAX_ATTENDEES_PER_BOOKING, MAX_DANDIYA_PAIRS } from "@/lib/festival";
import { AGE_RULES } from "@/lib/pricing/prices";

export const NO_PAYER = -1;

const age = z
  .number({ error: "Enter an age" })
  .int({ error: "Age must be a whole number" })
  .min(0, { error: "Age can't be negative" })
  .max(AGE_RULES.max, { error: `Age must be ${AGE_RULES.max} or less` });

export const attendeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Enter a name" })
    .max(80, { error: "Name is too long" }),
  age,
  days: z
    .array(z.enum(FESTIVAL.days))
    .min(1, { error: "Pick at least one day" })
    .refine((days) => new Set(days).size === days.length, { error: "A day is picked twice" }),
});

export const payerSchema = z.object({
  /** Position of the paying person in the attendee list. */
  index: z.number().int(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, { error: "Enter a valid phone number" }),
  email: z.union([z.literal(""), z.email({ error: "Enter a valid email or leave it empty" })]),
});

export const bookingSchema = z
  .object({
    attendees: z
      .array(attendeeSchema)
      .min(1, { error: "Add at least one person who is coming" })
      .max(MAX_ATTENDEES_PER_BOOKING, {
        error: `One booking can hold up to ${MAX_ATTENDEES_PER_BOOKING} people. Split larger groups.`,
      }),
    payer: payerSchema,
    dandiyaPairs: z
      .number()
      .int()
      .min(0)
      .max(MAX_DANDIYA_PAIRS, { error: `Up to ${MAX_DANDIYA_PAIRS} pairs per booking` }),
  })
  .superRefine((booking, ctx) => {
    const payer = booking.attendees[booking.payer.index];
    if (!payer) {
      ctx.addIssue({ code: "custom", path: ["payer", "index"], message: "Choose who is paying: tap “Make payer” next to an adult." });
    } else if (payer.age < AGE_RULES.payerFrom) {
      ctx.addIssue({ code: "custom", path: ["payer", "index"], message: `The person paying must be ${AGE_RULES.payerFrom} or older.` });
    }
  });

export type BookingInput = z.infer<typeof bookingSchema>;
export type AttendeeInput = z.infer<typeof attendeeSchema>;
