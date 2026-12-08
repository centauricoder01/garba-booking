/**
 * Public ticket links, the ones inside the QR code.
 *
 * A link carries the booking reference plus a short signature, e.g.
 * /ticket/GRB-ZH34GV.k3J9...  Only the server can make the signature
 * (it uses SESSION_SECRET), so nobody can view other bookings by guessing
 * reference codes. No login is needed to open a valid link.
 */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";

function signature(reference: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set.");
  return createHmac("sha256", secret).update(`ticket:${reference}`).digest("base64url").slice(0, 22);
}

export function ticketTokenFor(reference: string): string {
  return `${reference}.${signature(reference)}`;
}

/** Returns the booking reference if the token is genuine, otherwise null. */
export function referenceFromToken(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;

  const reference = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(signature(reference));
  return given.length === expected.length && timingSafeEqual(given, expected) ? reference : null;
}

/**
 * The address people's phones should open. Set APP_URL when the app runs
 * behind a different public address (or on a LAN IP for testing on a phone);
 * otherwise it is taken from the incoming request.
 */
export async function appOrigin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

export async function ticketLinks(reference: string) {
  const path = `/ticket/${ticketTokenFor(reference)}`;
  const origin = await appOrigin();
  return { ticketUrl: `${origin}${path}`, pdfUrl: `${path}/pdf` };
}
