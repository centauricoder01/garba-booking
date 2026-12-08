/**
 * Festival settings. Change the dates or name here and the whole app follows.
 * Dates are plain "YYYY-MM-DD" strings in the temple's local time zone.
 */
export const FESTIVAL = {
  name: "Navratri Garba Festival",
  edition: "2027",
  venue: "Temple Main Hall",
  timeZone: "America/Chicago",
  days: ["2027-10-08", "2027-10-09", "2027-10-10", "2027-10-11", "2027-10-12"],
} as const;

export type FestivalDay = (typeof FESTIVAL.days)[number];

/** Largest group one booking can hold. Bigger groups split into two bookings. */
export const MAX_ATTENDEES_PER_BOOKING = 20;
export const MAX_DANDIYA_PAIRS = 30;

export function isFestivalDay(value: string): value is FestivalDay {
  return (FESTIVAL.days as readonly string[]).includes(value);
}

/** Today's date ("YYYY-MM-DD") as seen at the temple, not on the server. */
export function todayAtTemple(now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FESTIVAL.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** A day can be booked until it is over at the temple (same-day booking is fine). */
export function isDayOpen(day: string, now: Date = new Date()): boolean {
  return day >= todayAtTemple(now);
}

export function openFestivalDays(now: Date = new Date()): FestivalDay[] {
  return FESTIVAL.days.filter((day) => isDayOpen(day, now));
}

/** The night the door list opens on: tonight during the festival, else the next (or last) night. */
export function defaultDoorDay(now: Date = new Date()): FestivalDay {
  return openFestivalDays(now)[0] ?? FESTIVAL.days[FESTIVAL.days.length - 1];
}
