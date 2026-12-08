import { ArrowRight, Banknote, Music2, Receipt, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { BookingsTable } from "@/components/bookings-table";
import { Card, CardHeader } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/current-user";
import { FESTIVAL } from "@/lib/festival";
import { formatDay, formatMoney, pluralize } from "@/lib/format";
import { LINE_LABEL } from "@/lib/labels";
import { getDashboardStats, listBookings } from "@/server/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const admin = await requireUser("admin");
  const [stats, recent] = await Promise.all([getDashboardStats(), listBookings({ limit: 8 })]);

  const busiestDay = Math.max(1, ...stats.perDay.map((row) => row.expected));

  return (
    <>
      <PageHeader title={`Hello, ${admin.name.split(" ")[0]}`} description={`${FESTIVAL.name} ${FESTIVAL.edition} at a glance.`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Takings" value={formatMoney(stats.revenueCents)} icon={<Banknote className="size-[18px]" />} hint="Paid bookings only" />
        <StatCard
          label="Paid bookings"
          value={stats.paidBookings}
          icon={<Receipt className="size-[18px]" />}
          hint={stats.pendingBookings > 0 ? `${stats.pendingBookings} awaiting payment` : "None awaiting payment"}
        />
        <StatCard label="People booked" value={stats.people} icon={<Users className="size-[18px]" />} hint="Including under-5s" />
        <StatCard label="Dandiya pairs" value={stats.dandiyaPairs} icon={<Music2 className="size-[18px]" />} hint="To hand out at the door" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Attendance by night" description="Expected guests and how many have checked in." />
          <ul className="space-y-1 p-3 sm:p-4">
            {FESTIVAL.days.map((day) => {
              const row = stats.perDay.find((entry) => entry.day === day);
              const expected = row?.expected ?? 0;
              const checkedIn = row?.checkedIn ?? 0;
              return (
                <li key={day}>
                  <Link href={`/admin/door-list?day=${day}`} className="group block rounded-xl px-3 py-2.5 hover:bg-stone-50">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{formatDay(day)}</span>
                      <span className="flex items-center gap-1 text-stone-500">
                        {checkedIn} / {pluralize(expected, "guest")}
                        <ArrowRight className="size-3.5 opacity-0 transition group-hover:opacity-100" />
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                      <div className="relative h-full rounded-full bg-brand-200" style={{ width: `${(expected / busiestDay) * 100}%` }}>
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-brand-700"
                          style={{ width: expected ? `${(checkedIn / expected) * 100}%` : 0 }}
                        />
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Ticket sales" description="What has been sold so far." />
          {stats.lineTotals.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-stone-500">No sales yet.</p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <tbody className="divide-y divide-stone-100">
                {stats.lineTotals
                  .toSorted((a, b) => b.totalCents - a.totalCents)
                  .map((row) => (
                    <tr key={row.kind}>
                      <td className="px-5 py-3 font-medium sm:px-6">{LINE_LABEL[row.kind]}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-stone-500 tabular-nums">× {row.quantity}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums sm:px-6">{formatMoney(row.totalCents)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader
          title="Latest bookings"
          action={
            <Link href="/admin/bookings" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              View all
            </Link>
          }
          className="pb-4"
        />
        <BookingsTable bookings={recent} hrefBase="/admin/bookings" showCashier />
      </Card>
    </>
  );
}
