import type { Metadata } from "next";
import { BookingsTable } from "@/components/bookings-table";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/current-user";
import { listBookings } from "@/server/queries";

export const metadata: Metadata = { title: "Recent bookings" };

export default async function RecentBookingsPage() {
  const cashier = await requireUser("cashier");
  const bookings = await listBookings({ cashierId: cashier.id, limit: 50 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Your recent bookings</h1>
        <p className="mt-1 text-stone-500">The last 50 bookings you took. Open one to reprint the receipt.</p>
      </div>
      <Card className="overflow-hidden">
        <BookingsTable bookings={bookings} hrefBase="/bookings" emptyText="You haven't taken any bookings yet." />
      </Card>
    </div>
  );
}
