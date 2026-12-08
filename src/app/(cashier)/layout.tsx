import { History, LogOut, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand";
import { NavLink } from "@/components/nav-link";
import { requireUser } from "@/lib/auth/current-user";
import { FESTIVAL } from "@/lib/festival";
import { logoutCashier } from "@/server/auth-actions";

const navItems = [
  { href: "/book", label: "New booking", icon: Plus },
  { href: "/bookings", label: "Recent", icon: History },
];

export default async function CashierLayout({ children }: { children: ReactNode }) {
  const cashier = await requireUser("cashier");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-900/[0.07] bg-white/85 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <BrandLogo subtitle={`${FESTIVAL.name} ${FESTIVAL.edition}`} className="mr-auto" />

          <nav className="flex items-center gap-1">
            {navItems.map(({ href, label, icon: Icon }) => (
              <NavLink
                key={href}
                href={href}
                className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100 hover:text-stone-900 sm:px-3"
                activeClassName="bg-brand-50 text-brand-800 hover:bg-brand-50 hover:text-brand-800"
              >
                <Icon className="size-4" />
                <span className="hidden sm:inline">{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 border-l border-stone-200 pl-3 sm:pl-4">
            <div className="hidden text-right leading-tight md:block">
              <p className="text-sm font-semibold text-stone-900">{cashier.name}</p>
              <p className="text-xs text-stone-500">Cashier</p>
            </div>
            <form action={logoutCashier}>
              <button
                type="submit"
                title="Sign out"
                className="flex size-9 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              >
                <LogOut className="size-4" />
                <span className="sr-only">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
