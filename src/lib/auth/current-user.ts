/**
 * The one place pages and server actions ask "who is signed in?".
 * It re-checks the database every time, so a deactivated account is locked
 * out immediately, even if its cookie has not expired yet.
 */
import "server-only";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { users, type UserRole } from "@/lib/db/schema";
import { readSession } from "./session";

export type StaffUser = { id: string; name: string; email: string; role: UserRole };

export const LOGIN_PATH: Record<UserRole, string> = {
  cashier: "/login",
  admin: "/admin/login",
};

export const HOME_PATH: Record<UserRole, string> = {
  cashier: "/book",
  admin: "/admin",
};

/** Cached per request, so calling it from a layout and a page hits the database once. */
export const getCurrentUser = cache(async (role: UserRole): Promise<StaffUser | null> => {
  const session = await readSession(role);
  if (!session) return null;

  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(users)
    .where(and(eq(users.id, session.userId), eq(users.role, role), eq(users.isActive, true)))
    .limit(1);

  return user ?? null;
});

/** Use at the top of every protected page and server action. */
export async function requireUser(role: UserRole): Promise<StaffUser> {
  const user = await getCurrentUser(role);
  if (!user) redirect(LOGIN_PATH[role]);
  return user;
}
