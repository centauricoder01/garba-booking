import { appOrigin, referenceFromToken } from "@/lib/ticket-link";
import { getBookingByReference } from "@/server/queries";
import { buildTicketPdf } from "@/server/ticket-pdf";

/** The PDF version of a ticket. Same signed link as the ticket page, with /pdf on the end. */
export async function GET(_request: Request, context: RouteContext<"/ticket/[token]/pdf">) {
  const { token } = await context.params;
  const reference = referenceFromToken(decodeURIComponent(token));
  const booking = reference ? await getBookingByReference(reference) : null;
  if (!booking) {
    return new Response("Ticket not found", { status: 404 });
  }

  const pdf = await buildTicketPdf(booking, `${await appOrigin()}/ticket/${token}`);

  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="garba-ticket-${booking.reference}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
