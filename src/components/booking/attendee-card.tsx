"use client";

import { CreditCard, Trash2 } from "lucide-react";
import type { Dispatch } from "react";
import { Badge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { AGE_GROUP_TONE } from "@/lib/labels";
import { ageGroupFor, PRICES } from "@/lib/pricing/prices";
import { canPay, parseAge, type AttendeeDraft, type BookingAction, type PayerContact } from "./booking-state";
import { DayPicker } from "./day-picker";

type AttendeeCardProps = {
  person: AttendeeDraft;
  number: number;
  festivalDays: readonly string[];
  openDays: readonly string[];
  isPayer: boolean;
  payerContact: PayerContact;
  errors: Partial<Record<"name" | "age" | "days" | "phone" | "email", string>>;
  dispatch: Dispatch<BookingAction>;
};

export function AttendeeCard({
  person,
  number,
  festivalDays,
  openDays,
  isPayer,
  payerContact,
  errors,
  dispatch,
}: AttendeeCardProps) {
  const age = parseAge(person.age);
  const fieldId = (field: string) => `${person.id}-${field}`;
  const hasError = Object.values(errors).some(Boolean);

  return (
    <li
      id={person.id}
      className={cn(
        "scroll-mt-24 rounded-2xl p-4 ring-1 transition-colors sm:p-5",
        isPayer ? "bg-brand-50/50 ring-2 ring-brand-300" : "bg-stone-50/70 ring-stone-900/[0.06]",
        hasError && !isPayer && "ring-red-200",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-stone-600 ring-1 ring-stone-200">
          {number}
        </span>
        <AgeGroupBadge age={age} />

        <div className="ml-auto flex items-center gap-1">
          {isPayer ? (
            <span className="flex items-center gap-1.5 rounded-lg bg-brand-700 px-2.5 py-1.5 text-xs font-semibold text-white">
              <CreditCard className="size-3.5" />
              Paying
            </span>
          ) : (
            canPay(person) && (
              <button
                type="button"
                onClick={() => dispatch({ type: "payer/choose", id: person.id })}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-50"
              >
                <CreditCard className="size-4" />
                Make payer
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => dispatch({ type: "attendee/remove", id: person.id })}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-stone-500 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="size-4" />
            <span className="sr-only">Remove person {number}</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_6.5rem] gap-3">
        <Field label="Name" htmlFor={fieldId("name")} error={errors.name}>
          <Input
            id={fieldId("name")}
            value={person.name}
            invalid={Boolean(errors.name)}
            placeholder="Full name"
            autoComplete="off"
            onChange={(e) => dispatch({ type: "attendee/update", id: person.id, field: "name", value: e.target.value })}
          />
        </Field>
        <Field label="Age" htmlFor={fieldId("age")} error={errors.age}>
          <Input
            id={fieldId("age")}
            value={person.age}
            invalid={Boolean(errors.age)}
            inputMode="numeric"
            maxLength={3}
            placeholder="Years"
            onChange={(e) =>
              dispatch({ type: "attendee/update", id: person.id, field: "age", value: e.target.value.replace(/\D/g, "") })
            }
          />
        </Field>
      </div>

      {isPayer && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Payer's phone" htmlFor={fieldId("phone")} error={errors.phone}>
            <Input
              id={fieldId("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="(555) 123-4567"
              value={payerContact.phone}
              invalid={Boolean(errors.phone)}
              onChange={(e) => dispatch({ type: "payer/contact", field: "phone", value: e.target.value })}
            />
          </Field>
          <Field label="Payer's email" htmlFor={fieldId("email")} error={errors.email} optional>
            <Input
              id={fieldId("email")}
              type="email"
              autoComplete="off"
              placeholder="name@example.com"
              value={payerContact.email}
              invalid={Boolean(errors.email)}
              onChange={(e) => dispatch({ type: "payer/contact", field: "email", value: e.target.value })}
            />
          </Field>
        </div>
      )}

      <div className="mt-4 space-y-2">
        <p className="text-sm font-medium text-stone-700">Coming on</p>
        <DayPicker
          label={`Days for person ${number}`}
          festivalDays={festivalDays}
          openDays={openDays}
          selected={person.days}
          onToggle={(day) => dispatch({ type: "attendee/toggleDay", id: person.id, day })}
          onSetAll={(days) => dispatch({ type: "attendee/setDays", id: person.id, days })}
        />
        {errors.days && <p className="text-[13px] font-medium text-red-600">{errors.days}</p>}
      </div>
    </li>
  );
}

function AgeGroupBadge({ age }: { age: number | null }) {
  if (age === null) return <Badge>Enter age</Badge>;

  const group = ageGroupFor(age);
  const text = {
    adult: `Adult · ${formatMoney(PRICES.dayPassAdult)}/day`,
    child: `Child · ${formatMoney(PRICES.dayPassChild)}/day`,
    infant: "Under 5 · free",
  }[group];

  return <Badge tone={AGE_GROUP_TONE[group]}>{text}</Badge>;
}
