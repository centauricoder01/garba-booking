/**
 * Creates the first admin and cashier accounts from environment variables.
 * Safe to run more than once: existing emails are left untouched.
 *
 *   npm run db:seed
 */
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/neon-http";
import { users, type UserRole } from "../src/lib/db/schema";

const db = drizzle(neon(requireEnv("DATABASE_URL")));

const accounts: { role: UserRole; prefix: string }[] = [
  { role: "admin", prefix: "SEED_ADMIN" },
  { role: "cashier", prefix: "SEED_CASHIER" },
];

async function main() {
  for (const { role, prefix } of accounts) {
    const email = requireEnv(`${prefix}_EMAIL`).trim().toLowerCase();
    const inserted = await db
      .insert(users)
      .values({
        name: requireEnv(`${prefix}_NAME`),
        email,
        passwordHash: await bcrypt.hash(requireEnv(`${prefix}_PASSWORD`), 12),
        role,
      })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });

    console.log(inserted.length ? `Created ${role}: ${email}` : `Skipped ${role}: ${email} already exists`);
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return value;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
