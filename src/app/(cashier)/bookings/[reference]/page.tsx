import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingReceipt } from "@/components/booking/booking-receipt";
import { TicketQrCard } from "@/components/booking/ticket-qr-card";
import { PrintButton } from "@/components/print-button";
import { requireUser } from "@/lib/auth/current-user";
import { ticketLinks } from "@/lib/ticket-link";
import { getBookingByReference } from "@/server/queries";

export const metadata: Metadata = { title: "Booking" };

export default async function BookingConfirmationPage({ params }: PageProps<"/bookings/[reference]">) {
  await requireUser("cashier");
  const { reference } = await params;
  const booking = await getBookingByReference(reference);
  if (!booking) notFound();

  const links = booking.status === "paid" ? await ticketLinks(booking.reference) : null;

  return (
    <div className="space-y-6">
      {links ? (
        <TicketQrCard reference={booking.reference} ticketUrl={links.ticketUrl}>
          <PrintButton label="Print receipt" />
        </TicketQrCard>
      ) : (
        <div className="print:hidden">
          <PrintButton label="Print receipt" />
        </div>
      )}

      <BookingReceipt booking={booking} showPayer={false} />
    </div>
  );
}
