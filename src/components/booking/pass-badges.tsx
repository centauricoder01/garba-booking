import { Badge } from "@/components/ui/badge";
import { passesFor, type PersonPasses } from "@/lib/booking/passes";
import type { PassType } from "@/lib/db/schema";
import { formatDay } from "@/lib/format";
import { AGE_GROUP_TONE, PASS_LABEL, PASS_TONE } from "@/lib/labels";
import { AGE_GROUP_LABEL, type AgeGroup } from "@/lib/pricing/prices";

/** One badge per night (or a single all-days badge) for one person. */
export function PassBadges({ passes }: { passes: PersonPasses }) {
  if (passes.allDays) {
    return <Badge tone={PASS_TONE.all_days}>All-days pass · every night</Badge>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {passes.nights.map(({ day, pass }) => (
        <Badge key={day} tone={PASS_TONE[pass]}>
          {formatDay(day)} · {PASS_LABEL[pass]}
        </Badge>
      ))}
    </div>
  );
}

type PeopleWithPassesProps = {
  attendees: readonly { id: string; name: string; age: number; ageGroup: AgeGroup }[];
  admissions: readonly { attendeeId: string; day: string; pass: PassType }[];
};

/** Everyone in a booking, with what lets them in on which night. */
export function PeopleWithPasses({ attendees, admissions }: PeopleWithPassesProps) {
  return (
    <ul className="divide-y divide-stone-100">
      {attendees.map((person) => (
        <li key={person.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-stone-900">{person.name}</span>
            <span className="text-sm text-stone-500">{person.age}y</span>
            <Badge tone={AGE_GROUP_TONE[person.ageGroup]}>{AGE_GROUP_LABEL[person.ageGroup]}</Badge>
          </div>
          <PassBadges passes={passesFor(person.id, admissions)} />
        </li>
      ))}
    </ul>
  );
}
