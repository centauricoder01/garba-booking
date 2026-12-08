"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { dayOfMonth, formatDay } from "@/lib/format";

type DayPickerProps = {
  festivalDays: readonly string[];
  openDays: readonly string[];
  selected: readonly string[];
  onToggle: (day: string) => void;
  onSetAll: (days: string[]) => void;
  label: string;
};

/** One tappable chip per festival night, plus an "every night" shortcut. */
export function DayPicker({ festivalDays, openDays, selected, onToggle, onSetAll, label }: DayPickerProps) {
  const allOpenSelected = openDays.length > 0 && openDays.every((day) => selected.includes(day));

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {festivalDays.map((day) => {
        const isOpen = openDays.includes(day);
        const isOn = selected.includes(day);
        return (
          <button
            key={day}
            type="button"
            disabled={!isOpen}
            aria-pressed={isOn}
            aria-label={formatDay(day, "long")}
            title={isOpen ? formatDay(day, "long") : "This day has passed"}
            onClick={() => onToggle(day)}
            className={cn(
              "flex h-14 w-12 flex-col items-center justify-center rounded-xl text-center ring-1 transition-colors ring-inset",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
              isOn
                ? "bg-brand-700 text-white ring-brand-700"
                : "bg-white text-stone-700 ring-stone-300 hover:bg-brand-50 hover:ring-brand-300",
              !isOpen && "cursor-not-allowed bg-stone-100 text-stone-400 line-through ring-stone-200 hover:bg-stone-100",
            )}
          >
            <span className={cn("text-[11px] font-semibold uppercase", isOn ? "text-white/80" : "text-stone-500")}>
              {formatDay(day, "weekday")}
            </span>
            <span className="text-lg leading-none font-bold">{dayOfMonth(day)}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onSetAll(allOpenSelected ? [] : [...openDays])}
        className={cn(
          "flex h-14 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold ring-1 transition-colors ring-inset",
          allOpenSelected
            ? "bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100"
            : "bg-white text-stone-600 ring-stone-300 hover:bg-stone-50",
        )}
      >
        {allOpenSelected && <Check className="size-4" />}
        {allOpenSelected ? "Every night" : "Select all"}
      </button>
    </div>
  );
}
