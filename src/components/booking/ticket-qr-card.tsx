"use client";

import { Check, QrCode, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type TicketQrCardProps = {
  reference: string;
  /** Full address of the public ticket page; this is what the QR code holds. */
  ticketUrl: string;
  /** Extra buttons shown next to Share, e.g. Print receipt. */
  children?: ReactNode;
};

/** The digital ticket: a QR code anyone can scan, plus ways to share it. */
export function TicketQrCard({ reference, ticketUrl, children }: TicketQrCardProps) {
  const [copied, setCopied] = useState(false);

  async function share() {
    // Phones open their share sheet (WhatsApp, SMS…); elsewhere we copy the link.
    if (navigator.share) {
      try {
        await navigator.share({ title: `Garba ticket ${reference}`, text: `Garba festival ticket ${reference}`, url: ticketUrl });
      } catch {
        // The customer closed the share sheet; nothing to do.
      }
    } else {
      await navigator.clipboard.writeText(ticketUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <Card className="flex flex-col items-center gap-6 p-5 sm:flex-row sm:p-6 print:shadow-none">
      <div className="rounded-2xl bg-white p-3 ring-1 ring-stone-200">
        <QRCodeSVG value={ticketUrl} size={156} fgColor="#4b0720" level="M" />
      </div>

      <div className="flex-1 text-center sm:text-left">
        <p className="flex items-center justify-center gap-2 font-semibold sm:justify-start">
          <QrCode className="size-5 text-brand-700" />
          Digital ticket
        </p>
        <p className="mt-1 text-sm text-stone-500">
          Scanning this code opens the full booking: who is coming, on which nights, and what was paid. Share it with the
          family.
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start print:hidden">
          <Button onClick={share}>
            {copied ? <Check className="size-4" /> : <Share2 className="size-4" />}
            {copied ? "Link copied" : "Share"}
          </Button>
          {children}
        </div>
      </div>
    </Card>
  );
}
