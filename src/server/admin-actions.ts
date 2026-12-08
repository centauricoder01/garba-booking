"use server";

/** Admin-only actions: staff accounts and door check-in. Each one checks the admin session first. */
import bcrypt from "bcryptjs";
import { and, eq, exists, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as z from "zod";
import { requireUser } from "@/lib/auth/current-user";
import { db } from "@/lib/db";
import { admissions, bookings, users } from "@/lib/db/schema";

export type FormState =
  | {
      ok?: boolean;
      message?: string;
      errors?: Record<string, string>;
      /** What was typed, so the form can be refilled after an error. */
      values?: Record<string, string>;
    }
  | undefined;

const password = z.string().min(10, { error: "Use at least 10 characters" }).max(200);

const newStaffSchema = z.object({
  name: z.string().trim().min(2, { error: "Enter a name" }).max(80),
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Enter a valid email" })),
  role: z.enum(["cashier", "admin"]),
  password,
});

export async function createStaff(_state: FormState, formData: FormData): Promise<FormState> {
  await requireUser("admin");

  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? ""),
  };
  const parsed = newStaffSchema.safeParse({ ...values, password: formData.get("password") });
  if (!parsed.success) {
    const errors = Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]));
    return { errors, values };
  }

  const { name, email, role } = parsed.data;
  const created = await db
    .insert(users)
    .values({ name, email, role, passwordHash: await bcrypt.hash(parsed.data.password, 12) })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });

  if (created.length === 0) {
    return { errors: { email: "Someone already uses this email" }, values };
  }

  revalidatePath("/admin/staff");
  return { ok: true, message: `${name} can now sign in as ${role === "admin" ? "an admin" : "a cashier"}.` };
}

export async function setStaffActive(userId: string, isActive: boolean): Promise<FormState> {
  const admin = await requireUser("admin");
  if (userId === admin.id && !isActive) {
    return { message: "You can't deactivate your own account." };
  }

  await db.update(users).set({ isActive }).where(eq(users.id, z.uuid().parse(userId)));
  revalidatePath("/admin/staff");
  return { ok: true };
}

export async function resetStaffPassword(_state: FormState, formData: FormData): Promise<FormState> {
  await requireUser("admin");

  const parsed = z.object({ userId: z.uuid(), password }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { errors: { password: parsed.error.issues[0]?.message ?? "Check the password" } };
  }

  await db
    .update(users)
    .set({ passwordHash: await bcrypt.hash(parsed.data.password, 12) })
    .where(eq(users.id, parsed.data.userId));
  return { ok: true, message: "Password updated." };
}

/** Marks a person as arrived at the door (or undoes it). Only paid bookings can be checked in. */
export async function setCheckedIn(admissionId: string, checkedIn: boolean): Promise<void> {
  const admin = await requireUser("admin");
  const id = z.uuid().parse(admissionId);

  const bookingIsPaid = exists(
    db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.id, admissions.bookingId), eq(bookings.status, "paid"))),
  );

  await db
    .update(admissions)
    .set(checkedIn ? { checkedInAt: new Date(), checkedInBy: admin.id } : { checkedInAt: null, checkedInBy: null })
    .where(
      and(
        eq(admissions.id, id),
        bookingIsPaid,
        // Checking in twice keeps the first arrival time.
        checkedIn ? isNull(admissions.checkedInAt) : undefined,
      ),
    );

  revalidatePath("/admin/door-list");
}
