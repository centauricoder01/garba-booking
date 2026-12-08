const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** 4550 -> "$45.50" */
export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

type DayStyle = "short" | "long" | "weekday";

const dayFormats: Record<DayStyle, Intl.DateTimeFormatOptions> = {
  short: { weekday: "short", month: "short", day: "numeric" }, // Fri, Oct 8
  long: { weekday: "long", month: "long", day: "numeric", year: "numeric" },
  weekday: { weekday: "short" }, // Fri
};

/**
 * Formats a "YYYY-MM-DD" festival day. The date is read as UTC midnight and
 * printed in UTC, so the server's or browser's time zone can never shift it.
 */
export function formatDay(day: string, style: DayStyle = "short"): string {
  const date = new Date(`${day}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", { ...dayFormats[style], timeZone: "UTC" }).format(date);
}

/** Day of the month, e.g. "8" for "2027-10-08". */
export function dayOfMonth(day: string): string {
  return String(Number(day.slice(8, 10)));
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
