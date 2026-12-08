"use client";

import { Minus, Plus } from "lucide-react";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  label: string;
};

/** A − [n] + control for small counts. */
export function Stepper({ value, onChange, min = 0, max, label }: StepperProps) {
  const button =
    "flex size-10 items-center justify-center rounded-xl text-stone-700 ring-1 ring-stone-300 ring-inset hover:bg-stone-50 disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${label}`}>
        <Minus className="size-4" />
      </button>
      <output aria-live="polite" className="w-10 text-center text-lg font-bold tabular-nums">
        {value}
      </output>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${label}`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}
