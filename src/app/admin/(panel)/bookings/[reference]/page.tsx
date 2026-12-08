import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { BookingReceipt } from "@/components/booking/booking-receipt";
import { TicketQrCard } from "@/components/booking/ticket-qr-card";
import { PrintButton } from "@/components/print-button";
import { requireUser } from "@/lib/auth/current-user";
import { ticketLinks } from "@/lib/ticket-link";
import { getBookingByReference } from "@/server/queries";

export const metadata: Metadata = { title: "Booking" };

export default async function AdminBookingPage({ params }: PageProps<"/admin/bookings/[reference]">) {
  await requireUser("admin");
  const { reference } = await params;
  const booking = await getBookingByReference(reference);
  if (!booking) notFound();
  const links = booking.status === "paid" ? await ticketLinks(booking.reference) : null;

  return (
    <>
      <Link href="/admin/bookings" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 hover:text-stone-900 print:hidden">
        <ArrowLeft className="size-4" />
        All bookings
      </Link>
      <PageHeader
        title={<span className="font-mono">{booking.reference}</span>}
        description={`${booking.payerName} · ${booking.payerPhone}`}
        actions={<PrintButton />}
      />
      {links && (
        <div className="mb-6">
          <TicketQrCard reference={booking.reference} ticketUrl={links.ticketUrl} />
        </div>
      )}
      <BookingReceipt booking={booking} />
    </>
  );
}
