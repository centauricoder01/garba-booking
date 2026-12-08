"use client";

import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";

export type DemoAccount = { email: string; password: string };

type DemoAccountCardProps = {
  account: DemoAccount;
  roleLabel: string;
  onUse: (account: DemoAccount) => void;
};

/** Test-only panel showing the demo login, with a button that fills the form. */
export function DemoAccountCard({ account, roleLabel, onUse }: DemoAccountCardProps) {
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <FlaskConical className="size-4" />
        Test {roleLabel} account
      </p>
      <dl className="mt-3 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
        <dt className="text-amber-800/80">Email</dt>
        <dd className="font-mono font-medium break-all text-stone-900 select-all">{account.email}</dd>
        <dt className="text-amber-800/80">Password</dt>
        <dd className="font-mono font-medium break-all text-stone-900 select-all">{account.password}</dd>
      </dl>
      <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={() => onUse(account)}>
        Fill in these details
      </Button>
    </div>
  );
}
