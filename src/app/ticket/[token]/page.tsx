import { CheckCircle2, Clock, Download, MapPin, Music2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { BrandLogo, FestiveMark, festivalDateRange } from "@/components/brand";
import { PeopleWithPasses } from "@/components/booking/pass-badges";
import { TicketLines } from "@/components/booking/ticket-lines";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { maskPhone } from "@/lib/booking/passes";
import { cn } from "@/lib/cn";
import { FESTIVAL } from "@/lib/festival";
import { formatDateTime, formatMoney, pluralize } from "@/lib/format";
import { appOrigin, referenceFromToken } from "@/lib/ticket-link";
import { getBookingByReference } from "@/server/queries";

export const metadata: Metadata = { title: "Your ticket" };

const STATUS = {
  paid: {
    icon: CheckCircle2,
    title: "Valid ticket",
    tone: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    iconTone: "text-emerald-600",
  },
  pending: {
    icon: Clock,
    title: "Not paid yet: not valid for entry",
    tone: "bg-amber-50 text-amber-900 ring-amber-200",
    iconTone: "text-amber-600",
  },
  cancelled: {
    icon: XCircle,
    title: "Cancelled: not valid for entry",
    tone: "bg-red-50 text-red-900 ring-red-200",
    iconTone: "text-red-600",
  },
};

/** What opens when someone scans the QR code. Public, but only with a genuine signed link. */
export default async function TicketPage({ params }: PageProps<"/ticket/[token]">) {
  const { token } = await params;
  const reference = referenceFromToken(decodeURIComponent(token));
  const booking = reference ? await getBookingByReference(reference) : null;
  if (!booking) notFound();

  const ticketUrl = `${await appOrigin()}/ticket/${token}`;
  const status = STATUS[booking.status];
  const StatusIcon = status.icon;

  return (
    <main className="min-h-dvh pb-12">
      <header className="festive-dots relative overflow-hidden bg-linear-to-br from-brand-700 via-brand-800 to-brand-950 px-5 pt-6 pb-24 text-white">
        <FestiveMark className="pointer-events-none absolute -top-20 -right-20 size-72 text-amber-300/20" />
        <div className="mx-auto max-w-2xl">
          <BrandLogo light subtitle="Booking ticket" />
          <p className="mt-8 text-sm font-semibold tracking-widest text-amber-300 uppercase">{festivalDateRange()}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {FESTIVAL.name} {FESTIVAL.edition}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-white/75">
            <MapPin className="size-4" />
            {FESTIVAL.venue}
          </p>
        </div>
      </header>

      <div className="relative mx-auto -mt-16 max-w-2xl space-y-4 px-4">
        <Card className="overflow-hidden">
          <div className={cn("flex items-center gap-3 px-5 py-4 ring-1 sm:px-6", status.tone)}>
            <StatusIcon className={cn("size-7 shrink-0", status.iconTone)} />
            <div>
              <p className="font-bold">{status.title}</p>
              {booking.paidAt && <p className="text-sm opacity-80">Paid {formatDateTime(booking.paidAt)}</p>}
            </div>
          </div>

          <div className="flex flex-col items-center gap-6 px-5 py-6 sm:flex-row sm:px-6">
            <div className="rounded-2xl bg-white p-3 ring-1 ring-stone-200">
              <QRCodeSVG value={ticketUrl} size={148} fgColor="#4b0720" level="M" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">Reference</p>
              <p className="font-mono text-3xl font-bold tracking-wider">{booking.reference}</p>
              <p className="mt-2 text-sm text-stone-600">
                Paid by <span className="font-semibold">{booking.payerName}</span> · {maskPhone(booking.payerPhone)}
              </p>
              <p className="text-sm text-stone-600">
                {pluralize(booking.attendees.length, "person", "people")} · {formatMoney(booking.totalCents)}
              </p>
              <a href={`/ticket/${token}/pdf`} className={cn(buttonStyles({ variant: "secondary", size: "sm" }), "mt-4")}>
                <Download className="size-4" />
                Download PDF
              </a>
            </div>
          </div>
        </Card>

        <Card className="px-5 py-5 sm:px-6">
          <h2 className="mb-3 font-semibold">People and passes</h2>
          <PeopleWithPasses attendees={booking.attendees} admissions={booking.admissions} />
          {booking.dandiyaPairs > 0 && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
              <Music2 className="size-4" />
              {pluralize(booking.dandiyaPairs, "pair")} of dandiya sticks to collect at the door
            </p>
          )}
        </Card>

        <Card className="px-5 py-3 sm:px-6">
          <TicketLines lines={booking.lines} />
          <p className="flex items-baseline justify-between border-t border-stone-100 pt-3 pb-2">
            <span className="font-semibold text-stone-700">{booking.status === "paid" ? "Total paid" : "Total"}</span>
            <span className="text-2xl font-bold tabular-nums">{formatMoney(booking.totalCents)}</span>
          </p>
        </Card>

        <p className="text-center text-sm text-stone-500">Show this page or the PDF at the entrance.</p>
      </div>
    </main>
  );
}
