/**
 * Login sessions, stored as a signed token in an http-only cookie.
 *
 * Cashiers and admins get separate cookies, so the counter and the admin
 * panel are two independent logins (signing out of one keeps the other).
 */
import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { UserRole } from "@/lib/db/schema";

type SessionPayload = { userId: string; role: UserRole };

const SESSION_HOURS = 12; // one festival shift

const COOKIE_NAME: Record<UserRole, string> = {
  cashier: "garba_cashier_session",
  admin: "garba_admin_session",
};

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(role: UserRole, userId: string) {
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  const token = await new SignJWT({ userId, role } satisfies SessionPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(secretKey());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME[role], token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/** Returns the signed-in user id for this role, or null if there is no valid session. */
export async function readSession(role: UserRole): Promise<SessionPayload | null> {
  const token = (await cookies()).get(COOKIE_NAME[role])?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify<SessionPayload>(token, secretKey(), { algorithms: ["HS256"] });
    return payload.role === role ? { userId: payload.userId, role } : null;
  } catch {
    return null; // expired or tampered with
  }
}

export async function deleteSession(role: UserRole) {
  (await cookies()).delete(COOKIE_NAME[role]);
}
