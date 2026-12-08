"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type NavLinkProps = {
  href: string;
  children: ReactNode;
  /** Only highlight on an exact match (for "home" links like /admin). */
  exact?: boolean;
  className?: string;
  activeClassName?: string;
};

/** A link that knows when it points at the current page. */
export function NavLink({ href, children, exact, className, activeClassName }: NavLinkProps) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn(className, active && activeClassName)}>
      {children}
    </Link>
  );
}
