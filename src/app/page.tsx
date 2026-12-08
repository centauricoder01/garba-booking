import { ArrowRight, LayoutDashboard, Ticket } from "lucide-react";
import Link from "next/link";
import { BrandLogo, DancersArt, festivalDateRange } from "@/components/brand";
import { FESTIVAL } from "@/lib/festival";

const portals = [
  {
    href: "/login",
    icon: Ticket,
    title: "Counter",
    text: "Cashiers: take bookings and payments.",
  },
  {
    href: "/admin/login",
    icon: LayoutDashboard,
    title: "Admin panel",
    text: "Bookings, door list, takings and staff.",
  },
];

export default function HomePage() {
  return (
    <main className="festive-dots relative flex min-h-dvh flex-col overflow-hidden bg-linear-to-br from-brand-700 via-brand-800 to-brand-950 px-5 py-8 text-white sm:px-10">
      <DancersArt className="absolute top-3 right-3 h-auto w-24 sm:w-32 xl:top-auto xl:right-10 xl:bottom-8 xl:w-[24rem]" />
      <BrandLogo light subtitle="Staff portal" />

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-12">
        <p className="text-sm font-semibold tracking-widest text-amber-300 uppercase">{festivalDateRange()}</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          {FESTIVAL.name} {FESTIVAL.edition}
        </h1>
        <p className="mt-3 text-lg text-white/75">{FESTIVAL.venue} · Choose where you are signing in.</p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {portals.map(({ href, icon: Icon, title, text }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-2xl bg-white p-6 text-stone-900 shadow-xl shadow-brand-950/30 transition hover:-translate-y-0.5"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" />
              </span>
              <span className="mt-5 flex items-center justify-between text-lg font-bold">
                {title}
                <ArrowRight className="size-5 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
              </span>
              <span className="mt-1 block text-sm text-stone-500">{text}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
