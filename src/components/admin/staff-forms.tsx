"use client";

import { CheckCircle2, KeyRound, UserPlus } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { createStaff, resetStaffPassword, setStaffActive, type FormState } from "@/server/admin-actions";

export function CreateStaffForm() {
  const [state, formAction, pending] = useActionState(createStaff, undefined);

  return (
    <Card>
      <CardHeader icon={<UserPlus className="size-5" />} title="Add a staff member" description="They sign in with this email and password." />
      <form action={formAction} className="grid gap-4 px-5 py-5 sm:px-6">
        <SuccessNote state={state} />
        <Field label="Name" htmlFor="staff-name" error={state?.errors?.name}>
          <Input id="staff-name" name="name" defaultValue={state?.values?.name} required autoComplete="off" placeholder="e.g. Counter 2" />
        </Field>
        <Field label="Email" htmlFor="staff-email" error={state?.errors?.email}>
          <Input id="staff-email" name="email" type="email" defaultValue={state?.values?.email} required autoComplete="off" />
        </Field>
        <Field label="Role" htmlFor="staff-role">
          <Select id="staff-role" name="role" defaultValue={state?.values?.role ?? "cashier"} className="h-11 text-[15px]">
            <option value="cashier">Cashier: takes bookings at the counter</option>
            <option value="admin">Admin: this panel and the door list</option>
          </Select>
        </Field>
        <Field label="Password" htmlFor="staff-password" error={state?.errors?.password} hint="At least 10 characters.">
          <Input id="staff-password" name="password" type="password" required minLength={10} autoComplete="new-password" />
        </Field>
        <Button type="submit" variant="dark" loading={pending}>
          Add staff member
        </Button>
      </form>
    </Card>
  );
}

export function ActiveToggle({ userId, isActive, isSelf }: { userId: string; isActive: boolean; isSelf: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  if (isSelf) return <Badge tone="neutral">This is you</Badge>;

  return (
    <span className="flex flex-col items-start gap-1 sm:items-end">
      <Button
        size="sm"
        variant={isActive ? "danger" : "secondary"}
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await setStaffActive(userId, !isActive);
            setError(result?.ok ? undefined : result?.message);
          })
        }
      >
        {isActive ? "Deactivate" : "Reactivate"}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

export function ResetPasswordForm({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(resetStaffPassword, undefined);

  if (!open) {
    return (
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        <KeyRound className="size-3.5" />
        Reset password
      </Button>
    );
  }

  if (state?.ok) {
    return (
      <span className="flex items-center gap-1 text-sm font-medium text-emerald-700">
        <CheckCircle2 className="size-4" /> {state.message}
      </span>
    );
  }

  return (
    <form action={formAction} className="flex w-full flex-wrap items-start gap-2 sm:w-auto">
      <input type="hidden" name="userId" value={userId} />
      <div className="min-w-0 flex-1 sm:flex-none">
        <Input
          name="password"
          type="password"
          required
          minLength={10}
          autoFocus
          autoComplete="new-password"
          placeholder={`New password for ${name}`}
          aria-label={`New password for ${name}`}
          className="h-8 w-full rounded-lg text-sm sm:w-56"
        />
        {state?.errors?.password && <p className="mt-1 text-xs text-red-600">{state.errors.password}</p>}
      </div>
      <Button size="sm" type="submit" variant="dark" loading={pending}>
        Save
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}

function SuccessNote({ state }: { state: FormState }) {
  if (!state?.ok || !state.message) return null;
  return (
    <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
      <CheckCircle2 className="size-4 shrink-0" />
      {state.message}
    </p>
  );
}
