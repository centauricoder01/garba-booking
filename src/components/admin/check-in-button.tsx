"use client";

import { Check, Undo2 } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { cn } from "@/lib/cn";
import { setCheckedIn } from "@/server/admin-actions";

/** One tap to let someone in; tap again to undo a mistake. Updates instantly, saves in the background. */
export function CheckInButton({ admissionId, checkedIn, name }: { admissionId: string; checkedIn: boolean; name: string }) {
  const [optimisticCheckedIn, setOptimistic] = useOptimistic(checkedIn);
  const [, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      setOptimistic(!optimisticCheckedIn);
      await setCheckedIn(admissionId, !optimisticCheckedIn);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={optimisticCheckedIn}
      aria-label={optimisticCheckedIn ? `Undo check-in for ${name}` : `Check in ${name}`}
      title={optimisticCheckedIn ? "Tap to undo" : undefined}
      className={cn(
        "flex h-9 min-w-[7.5rem] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors print:hidden",
        optimisticCheckedIn
          ? "bg-emerald-600 text-white hover:bg-emerald-700"
          : "bg-white text-stone-700 ring-1 ring-stone-300 ring-inset hover:bg-emerald-50 hover:text-emerald-800 hover:ring-emerald-300",
      )}
    >
      {optimisticCheckedIn ? (
        <>
          <Check className="size-4" />
          Checked in
          <Undo2 className="size-3.5 opacity-60" />
        </>
      ) : (
        "Check in"
      )}
    </button>
  );
}
