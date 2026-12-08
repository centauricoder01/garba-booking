"use client";

import { AlertCircle, CheckCircle2, Loader2, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import { cancelPendingBooking, confirmPayment } from "@/server/booking-actions";

/** Demo only: the "payment" completes on its own after this many seconds. */
const PAYMENT_SECONDS = 5;

export type PendingPayment = { bookingId: string; reference: string; totalCents: number };

type PaymentDialogProps = {
  payment: PendingPayment | null;
  /** Called after the customer backs out, so the form can be edited again. */
  onCancelled: () => void;
};

export function PaymentDialog({ payment, onCancelled }: PaymentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (payment && !dialog.open) dialog.showModal();
    if (!payment && dialog.open) dialog.close();
  }, [payment]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="payment-title"
      // Escape is handled by the panel below, so the booking is cancelled properly.
      onCancel={(event) => event.preventDefault()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-stone-950/60 backdrop:backdrop-blur-sm"
    >
      {payment && <PaymentPanel key={payment.bookingId} payment={payment} onCancelled={onCancelled} />}
    </dialog>
  );
}

type Phase = "waiting" | "confirming" | "paid" | "cancelling" | "failed";

function PaymentPanel({ payment, onCancelled }: { payment: PendingPayment; onCancelled: () => void }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("waiting");
  const [secondsLeft, setSecondsLeft] = useState(PAYMENT_SECONDS);
  const [error, setError] = useState<string | null>(null);

  async function completePayment() {
    setPhase("confirming");
    const result = await confirmPayment(payment.bookingId);
    if (!result.ok) {
      setError(result.error);
      setPhase("failed");
      return;
    }
    setPhase("paid");
    // A short pause so the cashier sees the success state.
    setTimeout(() => router.push(`/bookings/${result.data.reference}`), 1200);
  }

  async function cancel() {
    setPhase("cancelling");
    await cancelPendingBooking(payment.bookingId);
    onCancelled();
  }

  // The dummy payment: count down one second at a time, then "receive" it.
  useEffect(() => {
    if (phase !== "waiting") return;
    const timer = setTimeout(() => {
      if (secondsLeft > 1) setSecondsLeft(secondsLeft - 1);
      else void completePayment();
    }, 1000);
    return () => clearTimeout(timer);
    // completePayment only changes when the payment does, which remounts this panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const amount = formatMoney(payment.totalCents);
  const qrValue = `garba-pay://booking/${payment.reference}?amount=${(payment.totalCents / 100).toFixed(2)}&currency=USD`;

  if (phase === "paid") {
    return (
      <div className="px-6 py-12 text-center" role="status">
        <CheckCircle2 className="mx-auto size-16 text-emerald-600" />
        <h2 id="payment-title" className="mt-4 text-2xl font-bold">Payment received</h2>
        <p className="mt-1 text-stone-500">{amount} · {payment.reference}</p>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm text-stone-500">
          <Loader2 className="size-4 animate-spin" /> Opening confirmation…
        </p>
      </div>
    );
  }

  return (
    <div
      className="px-6 pt-7 pb-6 text-center"
      onKeyDown={(event) => {
        if (event.key === "Escape" && phase === "waiting") void cancel();
      }}
    >
      <p className="text-sm font-semibold text-brand-700">Booking {payment.reference}</p>
      <h2 id="payment-title" className="mt-1 text-xl font-bold">Ask the customer to scan and pay</h2>
      <p className="mt-3 text-4xl font-bold tracking-tight tabular-nums">{amount}</p>

      <div className="relative mx-auto mt-5 w-fit rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <QRCodeSVG value={qrValue} size={184} fgColor="#4b0720" level="M" />
        <ScanLine className="absolute -top-3 -right-3 size-7 rounded-full bg-brand-700 p-1.5 text-white" />
      </div>

      {phase === "failed" ? (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-left text-sm font-medium text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : (
        <div className="mt-5 flex items-center justify-center gap-3" role="status" aria-live="polite">
          <CountdownRing secondsLeft={phase === "waiting" ? secondsLeft : 0} total={PAYMENT_SECONDS} />
          <p className="text-left text-sm text-stone-600">
            {phase === "waiting" && <>Waiting for payment…</>}
            {phase === "confirming" && <>Confirming payment…</>}
            {phase === "cancelling" && <>Cancelling…</>}
            <span className="block text-xs text-stone-400">Demo: payment completes automatically</span>
          </p>
        </div>
      )}

      <Button
        variant="secondary"
        className="mt-6 w-full"
        onClick={phase === "failed" ? onCancelled : cancel}
        disabled={phase === "confirming"}
        loading={phase === "cancelling"}
        autoFocus
      >
        {phase === "failed" ? "Back to booking" : "Cancel and edit booking"}
      </Button>
    </div>
  );
}

function CountdownRing({ secondsLeft, total }: { secondsLeft: number; total: number }) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const progress = secondsLeft / total;

  return (
    <div className="relative size-11">
      <svg viewBox="0 0 44 44" className="size-11 -rotate-90">
        <circle cx="22" cy="22" r={radius} fill="none" strokeWidth="4" className="stroke-stone-200" />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="stroke-brand-600 transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">
        {secondsLeft > 0 ? secondsLeft : <Loader2 className="size-4 animate-spin text-brand-700" />}
      </span>
    </div>
  );
}
