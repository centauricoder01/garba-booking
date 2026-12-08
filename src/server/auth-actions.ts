"use server";

import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import * as z from "zod";
import { HOME_PATH, LOGIN_PATH } from "@/lib/auth/current-user";
import { createSession, deleteSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, type UserRole } from "@/lib/db/schema";

export type LoginState = { error?: string; email?: string } | undefined;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
});

/** Compared against when the email is unknown, so a wrong email and a wrong password take the same time. */
const DUMMY_HASH = "$2b$12$KlM.kTAWH6GabuRVTQRKzu88sujbGtJw3nMzT.eqlvR0DTHH4HAtG";

const WRONG_DETAILS = "That email and password don't match an active account.";

async function login(role: UserRole, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) {
    return { error: "Enter your email and password.", email };
  }

  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(and(eq(users.email, parsed.data.email), eq(users.role, role), eq(users.isActive, true)))
    .limit(1);

  const passwordMatches = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    return { error: WRONG_DETAILS, email };
  }

  await createSession(role, user.id);
  redirect(HOME_PATH[role]);
}

export async function loginCashier(_state: LoginState, formData: FormData) {
  return login("cashier", formData);
}

export async function loginAdmin(_state: LoginState, formData: FormData) {
  return login("admin", formData);
}

export async function logoutCashier() {
  await deleteSession("cashier");
  redirect(LOGIN_PATH.cashier);
}

export async function logoutAdmin() {
  await deleteSession("admin");
  redirect(LOGIN_PATH.admin);
}
