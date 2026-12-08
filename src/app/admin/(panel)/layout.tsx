import { ClipboardList, LayoutDashboard, LogOut, Receipt, UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand";
import { NavLink } from "@/components/nav-link";
import { requireUser } from "@/lib/auth/current-user";
import { logoutAdmin } from "@/server/auth-actions";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/bookings", label: "Bookings", icon: Receipt },
  { href: "/admin/door-list", label: "Door list", icon: ClipboardList },
  { href: "/admin/staff", label: "Staff", icon: UsersRound },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireUser("admin");

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-stone-950 px-4 py-6 text-stone-300 lg:flex print:hidden">
        <BrandLogo light subtitle="Admin panel" className="px-2" />
        <nav className="mt-10 flex flex-col gap-1">
          {navItems.map(({ href, label, icon: Icon, exact }) => (
            <NavLink
              key={href}
              href={href}
              exact={exact}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-white/5 hover:text-white"
              activeClassName="bg-white/10 text-white"
            >
              <Icon className="size-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white">
            {admin.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
            <p className="truncate text-xs text-stone-400">{admin.email}</p>
          </div>
          <form action={logoutAdmin}>
            <button type="submit" title="Sign out" className="rounded-lg p-2 text-stone-400 hover:bg-white/10 hover:text-white">
              <LogOut className="size-4" />
              <span className="sr-only">Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Phone and tablet top bar */}
      <header className="sticky top-0 z-30 bg-stone-950 text-stone-300 lg:hidden print:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <BrandLogo light subtitle="Admin panel" />
          <form action={logoutAdmin}>
            <button type="submit" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium hover:bg-white/10 hover:text-white">
              <LogOut className="size-4" />
              Sign out
            </button>
          </form>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {navItems.map(({ href, label, icon: Icon, exact }) => (
            <NavLink
              key={href}
              href={href}
              exact={exact}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold hover:text-white"
              activeClassName="bg-white/10 text-white"
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
