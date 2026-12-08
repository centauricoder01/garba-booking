import { formatDay } from "@/lib/format";
import { AGE_RULES } from "@/lib/pricing/prices";

type Person = { age: number | null; days: readonly string[] };

/**
 * Soft checks: things the cashier should notice, but that don't block the
 * booking (the cashier is a person at the counter and can judge).
 */
export function bookingWarnings(people: readonly Person[], festivalDays: readonly string[]): string[] {
  const warnings: string[] = [];

  const unaccompaniedDays = festivalDays.filter((day) => {
    const present = people.filter((p) => p.age !== null && p.days.includes(day));
    const hasKids = present.some((p) => p.age! < AGE_RULES.adultFrom);
    const hasGrownUp = present.some((p) => p.age! >= AGE_RULES.payerFrom);
    return hasKids && !hasGrownUp;
  });

  if (unaccompaniedDays.length > 0) {
    const days = unaccompaniedDays.map((day) => formatDay(day)).join(", ");
    warnings.push(`Children under 12 have no adult (18+) from this booking with them on ${days}.`);
  }

  return warnings;
}
