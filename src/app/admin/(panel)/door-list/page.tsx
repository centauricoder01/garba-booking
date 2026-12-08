import { Download, Music2, Phone, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckInButton } from "@/components/admin/check-in-button";
import { PageHeader } from "@/components/admin/page-header";
import { PrintButton } from "@/components/print-button";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { requireUser } from "@/lib/auth/current-user";
import { cn } from "@/lib/cn";
import { defaultDoorDay, FESTIVAL, isFestivalDay } from "@/lib/festival";
import { dayOfMonth, formatDay, pluralize } from "@/lib/format";
import { AGE_GROUP_TONE, PASS_LABEL, PASS_TONE } from "@/lib/labels";
import { AGE_GROUP_LABEL } from "@/lib/pricing/prices";
import { getAttendanceByDay, getDoorList, type DoorListRow } from "@/server/queries";

export const metadata: Metadata = { title: "Door list" };

export default async function DoorListPage({ searchParams }: PageProps<"/admin/door-list">) {
  await requireUser("admin");
  const params = await searchParams;
  const day = typeof params.day === "string" && isFestivalDay(params.day) ? params.day : defaultDoorDay();
  const search = typeof params.q === "string" ? params.q : "";

  const [rows, attendance] = await Promise.all([getDoorList(day, search), getAttendanceByDay()]);
  const tonight = attendance.find((row) => row.day === day);
  const groups = groupByBooking(rows);

  return (
    <>
      <PageHeader
        title="Door list"
        description={`Who may enter on ${formatDay(day, "long")}. Paid bookings only.`}
        actions={
          <>
            <a href={`/admin/door-list/export?day=${day}`} className={buttonStyles({ variant: "secondary" })}>
              <Download className="size-4" />
              CSV
            </a>
            <PrintButton />
          </>
        }
      />

      {/* Night picker */}
      <nav className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 print:hidden" aria-label="Festival nights">
        {FESTIVAL.days.map((festivalDay) => {
          const expected = attendance.find((row) => row.day === festivalDay)?.expected ?? 0;
          const active = festivalDay === day;
          return (
            <Link
              key={festivalDay}
              href={`/admin/door-list?day=${festivalDay}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-[5.5rem] shrink-0 flex-col items-center rounded-2xl px-3 py-2.5 ring-1 ring-inset",
                active ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-700 ring-stone-200 hover:ring-stone-300",
              )}
            >
              <span className={cn("text-xs font-semibold uppercase", active ? "text-white/70" : "text-stone-500")}>
                {formatDay(festivalDay, "weekday")}
              </span>
              <span className="text-xl font-bold">{dayOfMonth(festivalDay)}</span>
              <span className={cn("text-xs", active ? "text-white/70" : "text-stone-500")}>{pluralize(expected, "guest")}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <Tally label="Expected" value={tonight?.expected ?? 0} />
        <Tally label="Checked in" value={tonight?.checkedIn ?? 0} tone="text-emerald-700" />
        <Tally label="Still to come" value={(tonight?.expected ?? 0) - (tonight?.checkedIn ?? 0)} />
      </div>

      <form className="relative mb-5 print:hidden">
        <input type="hidden" name="day" value={day} />
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400" />
        <Input name="q" defaultValue={search} placeholder="Search name, reference or phone" className="pl-10" aria-label="Search the door list" />
      </form>

      {groups.length === 0 ? (
        <Card className="px-6 py-16 text-center text-sm text-stone-500">
          {search ? "Nobody matches that search tonight." : "No paid bookings for this night yet."}
        </Card>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <Card key={group.reference} className="overflow-hidden break-inside-avoid">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-stone-100 bg-stone-50/70 px-4 py-3 sm:px-5">
                <span className="font-mono font-bold">{group.reference}</span>
                <span className="text-sm font-medium text-stone-700">{group.payerName}</span>
                <span className="flex items-center gap-1 text-sm text-stone-500">
                  <Phone className="size-3.5" />
                  {group.payerPhone}
                </span>
                {group.dandiyaPairs > 0 && (
                  <Badge tone="amber" className="sm:ml-auto">
                    <Music2 className="size-3" />
                    {pluralize(group.dandiyaPairs, "pair")} of sticks
                  </Badge>
                )}
              </div>
              <ul className="divide-y divide-stone-100">
                {group.rows.map((row) => (
                  <li key={row.admissionId} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-stone-900">{row.attendeeName}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone={AGE_GROUP_TONE[row.ageGroup]}>
                          {AGE_GROUP_LABEL[row.ageGroup]} · {row.age}y
                        </Badge>
                        <Badge tone={PASS_TONE[row.pass]}>{PASS_LABEL[row.pass]}</Badge>
                      </div>
                    </div>
                    <CheckInButton admissionId={row.admissionId} checkedIn={row.checkedInAt !== null} name={row.attendeeName} />
                    <span className="hidden w-24 text-right text-sm print:block">{row.checkedInAt ? "✓ in" : "☐"}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function Tally({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <Card className="px-4 py-3">
      <p className="text-xs font-medium text-stone-500 sm:text-sm">{label}</p>
      <p className={cn("text-2xl font-bold tabular-nums", tone)}>{value}</p>
    </Card>
  );
}

/** Groups the night's rows by booking, so a family is checked in together. */
function groupByBooking(rows: DoorListRow[]) {
  const groups = new Map<string, Pick<DoorListRow, "reference" | "payerName" | "payerPhone" | "dandiyaPairs"> & { rows: DoorListRow[] }>();
  for (const row of rows) {
    const group = groups.get(row.reference) ?? {
      reference: row.reference,
      payerName: row.payerName,
      payerPhone: row.payerPhone,
      dandiyaPairs: row.dandiyaPairs,
      rows: [],
    };
    group.rows.push(row);
    groups.set(row.reference, group);
  }
  return [...groups.values()];
}
