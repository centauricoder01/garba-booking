import type { BadgeTone } from "@/components/ui/badge";
import type { AgeGroup } from "@/lib/pricing/prices";
import type { BookingStatus, LineKind, PassType } from "@/lib/db/schema";

/** Human-readable names for everything stored as a code in the database. */

export const LINE_LABEL: Record<LineKind, string> = {
  all_days_adult: "All-days pass · adult",
  all_days_child: "All-days pass · child",
  family: "Family pass (2 adults + 2 children)",
  day_adult: "Day pass · adult",
  day_child: "Day pass · child",
  dandiya: "Dandiya sticks (pair)",
};

export const PASS_LABEL: Record<PassType, string> = {
  all_days: "All-days",
  family: "Family pass",
  day: "Day pass",
  free: "Free · under 5",
};

export const PASS_TONE: Record<PassType, BadgeTone> = {
  all_days: "violet",
  family: "amber",
  day: "blue",
  free: "green",
};

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  cancelled: "Cancelled",
};

export const STATUS_TONE: Record<BookingStatus, BadgeTone> = {
  pending: "amber",
  paid: "green",
  cancelled: "neutral",
};

export const AGE_GROUP_TONE: Record<AgeGroup, BadgeTone> = {
  adult: "brand",
  child: "blue",
  infant: "green",
};
