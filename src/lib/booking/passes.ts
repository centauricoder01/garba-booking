import type { PassType } from "@/lib/db/schema";

type Admission = { attendeeId: string; day: string; pass: PassType };

export type PersonPasses =
  | { allDays: true }
  | { allDays: false; nights: { day: string; pass: PassType }[] };

/**
 * What lets one person in: either an all-days pass, or a pass per night.
 * Used by the receipt, the public ticket page and the PDF so they always agree.
 */
export function passesFor(attendeeId: string, admissions: readonly Admission[]): PersonPasses {
  const own = admissions.filter((admission) => admission.attendeeId === attendeeId);
  if (own.some((admission) => admission.pass === "all_days")) return { allDays: true };
  return {
    allDays: false,
    nights: own.map(({ day, pass }) => ({ day, pass })).sort((a, b) => a.day.localeCompare(b.day)),
  };
}

/** "•••• 0142": enough for the door to confirm a phone number without publishing it. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 4 ? `•••• ${digits.slice(-4)}` : "••••";
}
