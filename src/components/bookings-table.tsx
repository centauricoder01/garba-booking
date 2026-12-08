import { ChevronRight, Inbox } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatMoney } from "@/lib/format";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import type { BookingListItem } from "@/server/queries";

type BookingsTableProps = {
  bookings: BookingListItem[];
  /** Where a row links to, e.g. "/admin/bookings" -> /admin/bookings/GRB-ABC123 */
  hrefBase: string;
  showCashier?: boolean;
  emptyText?: string;
};

export function BookingsTable({ bookings, hrefBase, showCashier, emptyText = "No bookings yet." }: BookingsTableProps) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
        <Inbox className="size-8 text-stone-300" />
        <p className="text-sm text-stone-500">{emptyText}</p>
      </div>
    );
  }

  return (
    <>
      {/* Phones: stacked cards */}
      <ul className="divide-y divide-stone-100 md:hidden">
        {bookings.map((booking) => (
          <li key={booking.id}>
            <Link href={`${hrefBase}/${booking.reference}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{booking.reference}</span>
                  <Badge tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Badge>
                </div>
                <p className="mt-0.5 truncate text-sm text-stone-600">
                  {booking.payerName} · {booking.people} people
                </p>
              </div>
              <span className="font-semibold tabular-nums">{formatMoney(booking.totalCents)}</span>
              <ChevronRight className="size-4 text-stone-400" />
            </Link>
          </li>
        ))}
      </ul>

      {/* Tablets and up: a table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="border-b border-stone-100 text-xs font-semibold tracking-wide text-stone-500 uppercase">
            <tr>
              <th className="px-6 py-3">Reference</th>
              <th className="px-3 py-3">Payer</th>
              <th className="px-3 py-3">People</th>
              {showCashier && <th className="px-3 py-3">Cashier</th>}
              <th className="px-3 py-3">Time</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-6 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {bookings.map((booking) => (
              <tr key={booking.id} className="group relative hover:bg-stone-50">
                <td className="px-6 py-3.5">
                  {/* The link covers the whole row. */}
                  <Link href={`${hrefBase}/${booking.reference}`} className="font-mono font-semibold text-stone-900 after:absolute after:inset-0">
                    {booking.reference}
                  </Link>
                </td>
                <td className="px-3 py-3.5">
                  <p className="font-medium text-stone-900">{booking.payerName}</p>
                  <p className="text-xs text-stone-500">{booking.payerPhone}</p>
                </td>
                <td className="px-3 py-3.5 tabular-nums">{booking.people}</td>
                {showCashier && <td className="px-3 py-3.5 text-stone-600">{booking.cashierName}</td>}
                <td className="px-3 py-3.5 whitespace-nowrap text-stone-600">{formatDateTime(booking.paidAt ?? booking.createdAt)}</td>
                <td className="px-3 py-3.5">
                  <Badge tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Badge>
                </td>
                <td className="px-6 py-3.5 text-right font-semibold tabular-nums">{formatMoney(booking.totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
