/**
 * Ticket prices and age rules. All money is in whole cents so totals never
 * pick up floating-point rounding errors.
 */
export const PRICES = {
  dayPassAdult: 1500,
  dayPassChild: 800,
  allDaysAdult: 6000,
  allDaysChild: 3000,
  familyPass: 4000, // 2 adults + 2 children, one day
  dandiyaPair: 500,
} as const;

export const AGE_RULES = {
  /** Under this age a child comes in free and needs no ticket. */
  childFrom: 5,
  /** From this age a person pays the adult price. */
  adultFrom: 12,
  /** The person paying must be at least this old. */
  payerFrom: 18,
  max: 120,
} as const;

export type AgeGroup = "adult" | "child" | "infant";

export function ageGroupFor(age: number): AgeGroup {
  if (age >= AGE_RULES.adultFrom) return "adult";
  if (age >= AGE_RULES.childFrom) return "child";
  return "infant";
}

export const AGE_GROUP_LABEL: Record<AgeGroup, string> = {
  adult: "Adult",
  child: "Child",
  infant: "Under 5 · free",
};
