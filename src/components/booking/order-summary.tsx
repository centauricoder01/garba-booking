"use client";

import { AlertCircle, AlertTriangle, ArrowRight, CreditCard, Receipt, Sparkles, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatMoney, pluralize } from "@/lib/format";
import type { Quote } from "@/lib/pricing/engine";
import { TicketLines } from "./ticket-lines";

/** Where the booking stands on "who pays?". */
export type PayerStatus =
  | { kind: "chosen"; name: string }
  | { kind: "choose" } // there is an adult, but nobody is picked yet
  | { kind: "no-adult" } // every age is in and nobody is 18+: payment is blocked
  | { kind: "unknown" }; // ages still missing

type OrderSummaryProps = {
  quote: Quote;
  peopleCount: number;
  incompleteCount: number;
  payerStatus: PayerStatus;
  warnings: string[];
  submitError: string | null;
  submitting: boolean;
  onTakePayment: () => void;
};

export function OrderSummary({
  quote,
  peopleCount,
  incompleteCount,
  payerStatus,
  warnings,
  submitError,
  submitting,
  onTakePayment,
}: OrderSummaryProps) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-stone-100 px-5 py-4 sm:px-6">
        <Receipt className="size-5 text-brand-700" />
        <h2 className="font-semibold">Order summary</h2>
        <span className="ml-auto text-sm text-stone-500">{pluralize(peopleCount, "person", "people")}</span>
      </div>

      <div className="px-5 py-3 sm:px-6">
        {quote.lines.length > 0 ? (
          <TicketLines lines={quote.lines} />
        ) : (
          <p className="py-6 text-center text-sm text-stone-500">
            Add people and pick their nights.
            <br />
            The price shows up here as you go.
          </p>
        )}
      </div>

      <div className="space-y-3 border-t border-stone-100 bg-stone-50/60 px-5 py-4 sm:px-6">
        {quote.savingsCents > 0 && (
          <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
            <Sparkles className="size-4 shrink-0" />
            Best price applied: saves {formatMoney(quote.savingsCents)} on day passes
          </p>
        )}
        {incompleteCount > 0 && (
          <p className="flex items-start gap-2 text-sm text-stone-600">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-stone-400" />
            {pluralize(incompleteCount, "person needs", "people need")} an age and at least one night before they are priced.
          </p>
        )}
        {warnings.map((warning) => (
          <p key={warning} className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            {warning}
          </p>
        ))}

        {/* Once an error is showing, the "choose a payer" hint would just repeat it. */}
        {!(submitError && payerStatus.kind === "choose") && <PayerNote status={payerStatus} />}

        <div className="flex items-baseline justify-between pt-1">
          <span className="font-semibold text-stone-700">Total</span>
          <span className="text-3xl font-bold tracking-tight tabular-nums">{formatMoney(quote.totalCents)}</span>
        </div>

        {submitError && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {submitError}
          </p>
        )}

        <Button
          size="lg"
          className="w-full"
          onClick={onTakePayment}
          loading={submitting}
          disabled={payerStatus.kind === "no-adult"}
        >
          Take payment
          {!submitting && <ArrowRight className="size-4" />}
        </Button>
      </div>
    </Card>
  );
}

function PayerNote({ status }: { status: PayerStatus }) {
  switch (status.kind) {
    case "chosen":
      return (
        <p className="flex items-center gap-2 text-sm text-stone-700">
          <CreditCard className="size-4 shrink-0 text-brand-700" />
          <span>
            Paid by <span className="font-semibold">{status.name}</span>
          </span>
        </p>
      );
    case "choose":
      return (
        <p className="flex items-start gap-2 text-sm text-stone-600">
          <CreditCard className="mt-0.5 size-4 shrink-0 text-stone-400" />
          Tap “Make payer” next to the adult who is paying.
        </p>
      );
    case "no-adult":
      return (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          <UserX className="mt-0.5 size-4 shrink-0" />
          No one in this group is 18 or older. Please ask an adult to pay for this booking.
        </p>
      );
    case "unknown":
      return null;
  }
}
