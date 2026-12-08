/**
 * Test-only: shows the seeded login details on the sign-in pages so reviewers
 * can try the app straight away. Off unless SHOW_DEMO_LOGINS=true, and the
 * values come from environment variables, never from the code.
 */
import "server-only";
import type { UserRole } from "@/lib/db/schema";

export type DemoAccount = { email: string; password: string };

const ENV_PREFIX: Record<UserRole, string> = {
  admin: "SEED_ADMIN",
  cashier: "SEED_CASHIER",
};

export function getDemoAccount(role: UserRole): DemoAccount | null {
  if (process.env.SHOW_DEMO_LOGINS !== "true") return null;

  const email = process.env[`${ENV_PREFIX[role]}_EMAIL`];
  const password = process.env[`${ENV_PREFIX[role]}_PASSWORD`];
  return email && password ? { email, password } : null;
}
