/**
 * The pricing engine: turns "who is coming on which days" into the cheapest
 * set of tickets. It is a pure function with no I/O, so the browser (live
 * total) and the server (the amount actually charged) run the exact same code.
 *
 * How it finds the best price
 * ---------------------------
 * A person either holds an all-days pass, or is covered day by day. On a
 * given day, the people on day cover are a adults and c children; the
 * cheapest way to cover them is to use as many family passes (2 adults + 2
 * children) as fit, and day passes for everyone left over:
 *
 *     families = min(floor(a / 2), floor(c / 2))
 *     dayCost  = families * family + (a - 2*families) * adultDay + (c - 2*families) * childDay
 *
 * So the only real choice is WHO gets an all-days pass. People with the same
 * age group and the same days are interchangeable, so we group them into
 * "cohorts" and try every count per cohort (depth-first search). Cohorts
 * whose day passes cost less than an all-days pass are skipped, because an
 * all-days pass can never pay off for them. Groups are capped at 20 people,
 * so the search is always small.
 *
 * Ties go to the option with more all-days passes: same price, but the
 * customer can then come on any day.
 */
import { PRICES, ageGroupFor, type AgeGroup } from "./prices";

export type PricingAttendee = {
  age: number;
  days: readonly string[];
};

export type PricingInput = {
  festivalDays: readonly string[];
  attendees: readonly PricingAttendee[];
  dandiyaPairs: number;
};

export type PassType = "all_days" | "day" | "family" | "free";

export type LineKind = "all_days_adult" | "all_days_child" | "family" | "day_adult" | "day_child" | "dandiya";

export type QuoteLine = {
  kind: LineKind;
  /** The day a one-day pass is for; null for all-days passes and sticks. */
  day: string | null;
  quantity: number;
  unitCents: number;
  totalCents: number;
};

/** Which pass lets one person (by index in the input) in on one day. */
export type Admission = {
  attendeeIndex: number;
  day: string;
  pass: PassType;
};

export type Quote = {
  lines: QuoteLine[];
  admissions: Admission[];
  totalCents: number;
  /** The price on plain day passes, so the UI can show what was saved. */
  listPriceCents: number;
  savingsCents: number;
};

type TicketedGroup = Exclude<AgeGroup, "infant">;

type Person = {
  index: number;
  group: AgeGroup;
  days: string[];
};

type Cohort = {
  group: TicketedGroup;
  days: string[];
  members: Person[];
};

const DAY_PRICE: Record<TicketedGroup, number> = {
  adult: PRICES.dayPassAdult,
  child: PRICES.dayPassChild,
};

const ALL_DAYS_PRICE: Record<TicketedGroup, number> = {
  adult: PRICES.allDaysAdult,
  child: PRICES.allDaysChild,
};

/** A family pass is only used when it really is cheaper than the four day passes it replaces. */
const FAMILY_PASS_SAVES_MONEY = PRICES.familyPass < 2 * PRICES.dayPassAdult + 2 * PRICES.dayPassChild;

export function familyPassesFor(adults: number, children: number): number {
  if (!FAMILY_PASS_SAVES_MONEY) return 0;
  return Math.min(Math.floor(adults / 2), Math.floor(children / 2));
}

function dayCost(adults: number, children: number): number {
  const families = familyPassesFor(adults, children);
  return (
    families * PRICES.familyPass +
    (adults - 2 * families) * PRICES.dayPassAdult +
    (children - 2 * families) * PRICES.dayPassChild
  );
}

export function quoteBooking(input: PricingInput): Quote {
  const { festivalDays } = input;
  const people: Person[] = input.attendees.map((attendee, index) => ({
    index,
    group: ageGroupFor(attendee.age),
    days: normalizeDays(attendee.days, festivalDays),
  }));

  const ticketed = people.filter((person) => person.group !== "infant" && person.days.length > 0);
  const allDaysHolders = chooseAllDaysHolders(ticketed, festivalDays);

  const admissions: Admission[] = [];
  const lines: QuoteLine[] = [];

  // All-days passes: valid on every festival day.
  for (const group of ["adult", "child"] as const) {
    const holders = ticketed.filter((person) => person.group === group && allDaysHolders.has(person.index));
    pushLine(lines, group === "adult" ? "all_days_adult" : "all_days_child", null, holders.length, ALL_DAYS_PRICE[group]);
    for (const person of holders) {
      for (const day of festivalDays) admissions.push({ attendeeIndex: person.index, day, pass: "all_days" });
    }
  }

  // Everyone else, day by day: family passes first, then day passes.
  for (const day of festivalDays) {
    const onDay = (group: TicketedGroup) =>
      ticketed.filter((p) => p.group === group && !allDaysHolders.has(p.index) && p.days.includes(day));
    const adults = onDay("adult");
    const children = onDay("child");
    const families = familyPassesFor(adults.length, children.length);
    const inFamily = new Set([...adults.slice(0, 2 * families), ...children.slice(0, 2 * families)]);

    pushLine(lines, "family", day, families, PRICES.familyPass);
    pushLine(lines, "day_adult", day, adults.length - 2 * families, PRICES.dayPassAdult);
    pushLine(lines, "day_child", day, children.length - 2 * families, PRICES.dayPassChild);

    for (const person of [...adults, ...children]) {
      admissions.push({ attendeeIndex: person.index, day, pass: inFamily.has(person) ? "family" : "day" });
    }
    for (const person of people) {
      if (person.group === "infant" && person.days.includes(day)) {
        admissions.push({ attendeeIndex: person.index, day, pass: "free" });
      }
    }
  }

  pushLine(lines, "dandiya", null, Math.max(0, Math.floor(input.dandiyaPairs)), PRICES.dandiyaPair);

  const totalCents = sum(lines.map((line) => line.totalCents));
  const listPriceCents =
    sum(ticketed.map((person) => person.days.length * DAY_PRICE[person.group as TicketedGroup])) +
    Math.max(0, Math.floor(input.dandiyaPairs)) * PRICES.dandiyaPair;

  admissions.sort((a, b) => a.day.localeCompare(b.day) || a.attendeeIndex - b.attendeeIndex);

  return { lines, admissions, totalCents, listPriceCents, savingsCents: listPriceCents - totalCents };
}

/** Returns the indexes of the people who should get an all-days pass. */
function chooseAllDaysHolders(ticketed: Person[], festivalDays: readonly string[]): Set<number> {
  // Head-count per day if nobody had an all-days pass.
  const adultsOnDay = festivalDays.map((day) => countOn(ticketed, "adult", day));
  const childrenOnDay = festivalDays.map((day) => countOn(ticketed, "child", day));
  const dayIndex = new Map(festivalDays.map((day, i) => [day, i]));

  const cohorts = groupIntoCohorts(ticketed).filter(
    // An all-days pass can only pay off if it costs no more than that person's own day passes.
    (cohort) => cohort.days.length * DAY_PRICE[cohort.group] >= ALL_DAYS_PRICE[cohort.group],
  );

  const chosen = new Array<number>(cohorts.length).fill(0);
  let best = { cost: Infinity, passes: -1, counts: [...chosen] };

  const search = (cohortIndex: number, allDaysCost: number, passes: number) => {
    if (cohortIndex === cohorts.length) {
      const cost = allDaysCost + sum(festivalDays.map((_, d) => dayCost(adultsOnDay[d], childrenOnDay[d])));
      if (cost < best.cost || (cost === best.cost && passes > best.passes)) {
        best = { cost, passes, counts: [...chosen] };
      }
      return;
    }

    const cohort = cohorts[cohortIndex];
    const headcount = cohort.group === "adult" ? adultsOnDay : childrenOnDay;
    const daySlots = cohort.days.map((day) => dayIndex.get(day)!);

    for (let count = 0; count <= cohort.members.length; count++) {
      chosen[cohortIndex] = count;
      search(cohortIndex + 1, allDaysCost + count * ALL_DAYS_PRICE[cohort.group], passes + count);
      // Move one more person of this cohort off day cover for the next loop.
      for (const slot of daySlots) headcount[slot] -= 1;
    }
    // Put the head-count back the way we found it.
    for (const slot of daySlots) headcount[slot] += cohort.members.length + 1;
    chosen[cohortIndex] = 0;
  };

  search(0, 0, 0);

  const holders = new Set<number>();
  cohorts.forEach((cohort, i) => {
    for (const person of cohort.members.slice(0, best.counts[i])) holders.add(person.index);
  });
  return holders;
}

function groupIntoCohorts(people: Person[]): Cohort[] {
  const cohorts = new Map<string, Cohort>();
  for (const person of people) {
    const group = person.group as TicketedGroup;
    const key = `${group}|${person.days.join(",")}`;
    const cohort = cohorts.get(key) ?? { group, days: person.days, members: [] };
    cohort.members.push(person);
    cohorts.set(key, cohort);
  }
  return [...cohorts.values()];
}

/** Keeps only real festival days, without duplicates, in festival order. */
function normalizeDays(days: readonly string[], festivalDays: readonly string[]): string[] {
  const picked = new Set(days);
  return festivalDays.filter((day) => picked.has(day));
}

function countOn(people: Person[], group: TicketedGroup, day: string): number {
  return people.filter((person) => person.group === group && person.days.includes(day)).length;
}

function pushLine(lines: QuoteLine[], kind: LineKind, day: string | null, quantity: number, unitCents: number) {
  if (quantity > 0) lines.push({ kind, day, quantity, unitCents, totalCents: quantity * unitCents });
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
