import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { FESTIVAL, openFestivalDays } from "@/lib/festival";

export const metadata: Metadata = { title: "New booking" };

export default function NewBookingPage() {
  return <BookingForm festivalDays={FESTIVAL.days} openDays={openFestivalDays()} />;
}
