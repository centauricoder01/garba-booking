import { CalendarDays, Mail, Phone, Ticket, UserRound, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { formatDateTime, formatMoney, pluralize } from "@/lib/format";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import type { BookingDetails } from "@/server/queries";
import { PeopleWithPasses } from "./pass-badges";
import { TicketLines } from "./ticket-lines";

type BookingReceiptProps = {
  booking: BookingDetails;
  /** The payer's contact details are for admins; the cashier's confirmation page leaves them out. */
  showPayer?: boolean;
};

/** The full booking: who paid, what they paid for, and who may enter on which day. */
export function BookingReceipt({ booking, showPayer = true }: BookingReceiptProps) {
  const savingsCents = booking.listPriceCents - booking.totalCents;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="space-y-6">
        <Card>
          <CardHeader
            icon={<Users className="size-5" />}
            title="People and passes"
            description={pluralize(booking.attendees.length, "person", "people")}
          />
          <CardBody>
            <PeopleWithPasses attendees={booking.attendees} admissions={booking.admissions} />
          </CardBody>
        </Card>

        {showPayer && (
          <Card>
            <CardHeader icon={<UserRound className="size-5" />} title="Paid by" />
            <CardBody className="grid gap-3 text-sm sm:grid-cols-2">
              <Detail
                icon={<UserRound className="size-4" />}
                label="Name"
                value={`${booking.payerName} (${booking.payerAge})`}
              />
              <Detail icon={<Phone className="size-4" />} label="Phone" value={booking.payerPhone} />
              <Detail icon={<Mail className="size-4" />} label="Email" value={booking.payerEmail ?? "Not given"} />
              <Detail
                icon={<CalendarDays className="size-4" />}
                label={booking.paidAt ? "Paid" : "Created"}
                value={`${formatDateTime(booking.paidAt ?? booking.createdAt)} · by ${booking.cashier.name}`}
              />
            </CardBody>
          </Card>
        )}
      </div>

      <Card className="overflow-hidden lg:sticky lg:top-24">
        <div className="flex items-center gap-2 border-b border-stone-100 px-5 py-4 sm:px-6">
          <Ticket className="size-5 text-brand-700" />
          <h2 className="font-semibold">Tickets</h2>
          <Badge tone={STATUS_TONE[booking.status]} className="ml-auto">
            {STATUS_LABEL[booking.status]}
          </Badge>
        </div>
        <div className="px-5 py-3 sm:px-6">
          <TicketLines lines={booking.lines} />
        </div>
        <div className="space-y-1 border-t border-stone-100 bg-stone-50/60 px-5 py-4 sm:px-6">
          {savingsCents > 0 && (
            <p className="flex justify-between text-sm text-emerald-700">
              <span>Saved with best-price passes</span>
              <span className="font-semibold tabular-nums">{formatMoney(savingsCents)}</span>
            </p>
          )}
          <p className="flex items-baseline justify-between">
            <span className="font-semibold text-stone-700">{booking.status === "paid" ? "Total paid" : "Total"}</span>
            <span className="text-3xl font-bold tracking-tight tabular-nums">{formatMoney(booking.totalCents)}</span>
          </p>
        </div>
      </Card>
    </div>
  );
}

function Detail({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-3 rounded-xl bg-stone-50 p-3">
      <span className="mt-0.5 text-stone-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-stone-500">{label}</p>
        <p className="font-medium break-words text-stone-900">{value}</p>
      </div>
    </div>
  );
}
