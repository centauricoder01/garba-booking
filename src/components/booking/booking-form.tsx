"use client";

import { Music2, UserPlus, Users } from "lucide-react";
import { useMemo, useReducer, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Stepper } from "@/components/ui/stepper";
import { bookingSchema } from "@/lib/booking/schema";
import { bookingWarnings } from "@/lib/booking/warnings";
import { cn } from "@/lib/cn";
import { MAX_ATTENDEES_PER_BOOKING, MAX_DANDIYA_PAIRS } from "@/lib/festival";
import { formatMoney, pluralize } from "@/lib/format";
import { quoteBooking } from "@/lib/pricing/engine";
import { AGE_RULES, PRICES } from "@/lib/pricing/prices";
import { useInView } from "@/lib/use-in-view";
import { createPendingBooking } from "@/server/booking-actions";
import { AttendeeCard } from "./attendee-card";
import { bookingReducer, canPay, createInitialDraft, parseAge, payerOf, toBookingInput, type BookingDraft } from "./booking-state";
import { OrderSummary, type PayerStatus } from "./order-summary";
import { PaymentDialog, type PendingPayment } from "./payment-dialog";

type BookingFormProps = {
  festivalDays: readonly string[];
  /** Days that have not passed yet at the temple. */
  openDays: readonly string[];
};

export function BookingForm({ festivalDays, openDays }: BookingFormProps) {
  const [draft, dispatch] = useReducer(bookingReducer, undefined, createInitialDraft);
  const [showErrors, setShowErrors] = useState(false);
  // Once the summary's own pay button is on screen, the sticky bar would only repeat it.
  const summaryEndRef = useRef<HTMLDivElement>(null);
  const summaryButtonVisible = useInView(summaryEndRef);
  // A server error belongs to the details it was about; any edit clears it.
  const [serverError, setServerError] = useState<{ message: string; draft: BookingDraft } | null>(null);
  const [payment, setPayment] = useState<PendingPayment | null>(null);
  const [submitting, startSubmit] = useTransition();

  const input = useMemo(() => toBookingInput(draft, festivalDays), [draft, festivalDays]);
  const allErrors = useMemo(() => collectErrors(input), [input]);
  const errors = showErrors ? allErrors : {};

  const payer = payerOf(draft);
  const payerStatus = getPayerStatus(draft, payer?.name);

  // Live price: everyone with a valid age and at least one night is priced right away.
  const people = draft.attendees.map((person) => ({ age: parseAge(person.age), days: person.days }));
  const priceable = people.filter((p): p is { age: number; days: string[] } => p.age !== null && p.days.length > 0);
  const quote = quoteBooking({ festivalDays, attendees: priceable, dandiyaPairs: draft.dandiyaPairs });
  // With no adult at all, the "ask an adult to pay" message already says it all.
  const warnings = payerStatus.kind === "no-adult" ? [] : bookingWarnings(people, festivalDays);
  const isFull = draft.attendees.length >= MAX_ATTENDEES_PER_BOOKING;

  const submitError =
    showErrors && Object.keys(allErrors).length > 0
      ? (allErrors["payer.index"] ?? "Please fix the highlighted details first.")
      : serverError?.draft === draft
        ? serverError.message
        : null;

  function takePayment() {
    setShowErrors(true);
    setServerError(null);

    const firstError = Object.keys(allErrors)[0];
    if (firstError) {
      focusField(firstError, draft);
      return;
    }

    startSubmit(async () => {
      const result = await createPendingBooking(input);
      if (result.ok) setPayment(result.data);
      else setServerError({ message: result.error, draft });
    });
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">New booking</h1>
            <p className="mt-1 text-stone-500">
              Add everyone who is coming, then choose who pays. The total updates as you go.
            </p>
          </div>

          <Card id="people" className="scroll-mt-24">
            <CardHeader
              icon={<Users className="size-5" />}
              title="Who is coming?"
              description={`Include under-5s (free) so the door has their names. Anyone ${AGE_RULES.payerFrom}+ can be the payer.`}
            />
            <CardBody className="space-y-4">
              {draft.attendees.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-stone-200 px-4 py-8 text-center">
                  <p className="font-medium text-stone-700">No one added yet</p>
                  {errors.attendees && <p className="mt-2 text-sm font-medium text-red-600">{errors.attendees}</p>}
                </div>
              ) : (
                <ol className="space-y-3">
                  {draft.attendees.map((person, index) => (
                    <AttendeeCard
                      key={person.id}
                      person={person}
                      number={index + 1}
                      festivalDays={festivalDays}
                      openDays={openDays}
                      isPayer={person.id === payer?.id}
                      payerContact={draft.payerContact}
                      errors={{
                        ...pick(errors, `attendees.${index}.`),
                        ...(person.id === payer?.id ? pick(errors, "payer.") : {}),
                      }}
                      dispatch={dispatch}
                    />
                  ))}
                </ol>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="secondary" disabled={isFull} onClick={() => dispatch({ type: "attendee/add" })}>
                  <UserPlus className="size-4" />
                  Add person
                </Button>
                {isFull && <p className="text-sm text-stone-500">Up to {MAX_ATTENDEES_PER_BOOKING} people per booking.</p>}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              icon={<Music2 className="size-5" />}
              title="Dandiya sticks"
              description={`${formatMoney(PRICES.dandiyaPair)} a pair · ${pluralize(draft.dandiyaPairs, "pair")} selected`}
              action={
                <Stepper
                  label="pairs of dandiya sticks"
                  value={draft.dandiyaPairs}
                  max={MAX_DANDIYA_PAIRS}
                  onChange={(value) => dispatch({ type: "dandiya/set", value })}
                />
              }
              className="items-center pb-5 sm:pb-6"
            />
          </Card>
        </div>

        <aside className="lg:sticky lg:top-24">
          <OrderSummary
            quote={quote}
            peopleCount={draft.attendees.length}
            incompleteCount={draft.attendees.length - priceable.length}
            payerStatus={payerStatus}
            warnings={warnings}
            submitError={submitError}
            submitting={submitting}
            onTakePayment={takePayment}
          />
          <div ref={summaryEndRef} aria-hidden className="h-px" />
        </aside>
      </div>

      {/* Phone and tablet: total and pay button within reach until the summary's own button scrolls into view. */}
      <div
        inert={summaryButtonVisible}
        className={cn(
          "fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur transition-transform duration-200 lg:hidden",
          summaryButtonVisible && "translate-y-full",
        )}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="mr-auto min-w-0 leading-tight">
            <p className="truncate text-xs text-stone-500">
              {payerStatus.kind === "chosen" ? `Paid by ${payerStatus.name}` : pluralize(draft.attendees.length, "person", "people")}
            </p>
            <p className="text-xl font-bold tabular-nums">{formatMoney(quote.totalCents)}</p>
          </div>
          <Button size="lg" onClick={takePayment} loading={submitting} disabled={payerStatus.kind === "no-adult"}>
            Take payment
          </Button>
        </div>
      </div>

      <PaymentDialog payment={payment} onCancelled={() => setPayment(null)} />
    </>
  );
}

/** Where the booking stands on "who pays?", for the summary panel. */
function getPayerStatus(draft: BookingDraft, payerName: string | undefined): PayerStatus {
  if (payerName !== undefined) return { kind: "chosen", name: payerName.trim() || "the payer" };
  if (draft.attendees.some(canPay)) return { kind: "choose" };
  // Only say "no adult" once every age is filled in; until then an adult may still be added.
  const everyAgeKnown = draft.attendees.length > 0 && draft.attendees.every((p) => parseAge(p.age) !== null);
  return everyAgeKnown ? { kind: "no-adult" } : { kind: "unknown" };
}

/** Runs the shared rules and returns the first message per field, e.g. { "payer.phone": "..." }. */
function collectErrors(input: unknown): Record<string, string> {
  const result = bookingSchema.safeParse(input);
  const errors: Record<string, string> = {};
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const key = issue.path.join(".");
    errors[key] ??= issue.message;
  }
  return errors;
}

/** Picks the errors under one prefix: pick(errors, "payer.") -> { phone, email, ... }. */
function pick(errors: Record<string, string>, prefix: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, message]) => [key.slice(prefix.length), message]),
  );
}

/** Moves the cursor to the first field with a problem. */
function focusField(errorKey: string, draft: BookingDraft) {
  const [section, part, field] = errorKey.split(".");
  let elementId = "people";
  if (section === "attendees" && part !== undefined) {
    const person = draft.attendees[Number(part)];
    if (person) elementId = field === "days" ? person.id : `${person.id}-${field}`;
  }
  if (section === "payer" && part !== "index") {
    const payer = payerOf(draft);
    if (payer) elementId = `${payer.id}-${part}`;
  }
  const element = document.getElementById(elementId);
  element?.scrollIntoView({ behavior: "smooth", block: "center" });
  if (element instanceof HTMLInputElement) element.focus({ preventScroll: true });
}
