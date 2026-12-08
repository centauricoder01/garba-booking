import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { BookingsTable } from "@/components/bookings-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { requireUser } from "@/lib/auth/current-user";
import { bookingStatus, type BookingStatus } from "@/lib/db/schema";
import { STATUS_LABEL } from "@/lib/labels";
import { listBookings } from "@/server/queries";

export const metadata: Metadata = { title: "Bookings" };

export default async function AdminBookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  await requireUser("admin");
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q : "";
  const status = bookingStatus.enumValues.find((value) => value === params.status) as BookingStatus | undefined;

  const bookings = await listBookings({ search, status, limit: 200 });

  return (
    <>
      <PageHeader title="Bookings" description="Every booking taken at the counter, newest first." />

      <Card className="overflow-hidden">
        {/* A plain GET form: filters live in the URL, so a filtered view can be bookmarked or shared. */}
        <form className="flex flex-col gap-2 border-b border-stone-100 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400" />
            <Input name="q" defaultValue={search} placeholder="Search reference, name or phone" className="h-10 pl-10 text-sm" aria-label="Search bookings" />
          </div>
          <Select name="status" defaultValue={status ?? ""} aria-label="Filter by status" className="sm:w-48">
            <option value="">All statuses</option>
            {bookingStatus.enumValues.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Button type="submit" variant="dark" className="flex-1 sm:flex-none">
              Apply
            </Button>
            {(search || status) && (
              <Link href="/admin/bookings" className="flex h-10 items-center px-3 text-sm font-semibold text-stone-600 hover:text-stone-900">
                Clear
              </Link>
            )}
          </div>
        </form>

        <BookingsTable
          bookings={bookings}
          hrefBase="/admin/bookings"
          showCashier
          emptyText={search || status ? "No bookings match these filters." : "No bookings yet."}
        />
      </Card>
      {bookings.length === 200 && <p className="mt-3 text-sm text-stone-500">Showing the latest 200. Search to narrow it down.</p>}
    </>
  );
}
