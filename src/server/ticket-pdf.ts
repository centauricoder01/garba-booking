/**
 * Draws a booking as a printable PDF ticket, with the same QR code as the
 * ticket page. Built with pdf-lib, so it runs anywhere Node runs (no browser).
 */
import "server-only";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import QRCode from "qrcode";
import { maskPhone, passesFor } from "@/lib/booking/passes";
import { FESTIVAL } from "@/lib/festival";
import { formatDateTime, formatDay, formatMoney, pluralize } from "@/lib/format";
import { LINE_LABEL, PASS_LABEL, STATUS_LABEL } from "@/lib/labels";
import { AGE_GROUP_LABEL } from "@/lib/pricing/prices";
import type { BookingDetails } from "./queries";

// US Letter, in PDF points (1/72 inch).
const PAGE = { width: 612, height: 792, margin: 48 };
const CONTENT_WIDTH = PAGE.width - 2 * PAGE.margin;

const COLOR = {
  brand: hex("#b2174a"),
  brandDark: hex("#4b0720"),
  ink: hex("#1c1917"),
  muted: hex("#78716c"),
  line: hex("#e7e5e4"),
  white: rgb(1, 1, 1),
  amber: hex("#fcd34d"),
  status: { paid: hex("#047857"), pending: hex("#b45309"), cancelled: hex("#b91c1c") },
};

type Fonts = { regular: PDFFont; bold: PDFFont; mono: PDFFont };

export async function buildTicketPdf(booking: BookingDetails, ticketUrl: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Ticket ${booking.reference}`);
  pdf.setAuthor(`${FESTIVAL.name} ${FESTIVAL.edition}`);

  const fonts: Fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    mono: await pdf.embedFont(StandardFonts.CourierBold),
  };
  const qrImage = await pdf.embedPng(
    await QRCode.toBuffer(ticketUrl, { type: "png", width: 480, margin: 1, color: { dark: "#4b0720", light: "#ffffff" } }),
  );

  let page = pdf.addPage([PAGE.width, PAGE.height]);
  let y = drawHeader(page, fonts);

  // Reference, status and payer on the left; QR code on the right.
  const qrSize = 140;
  page.drawImage(qrImage, { x: PAGE.width - PAGE.margin - qrSize, y: y - qrSize, width: qrSize, height: qrSize });
  text(page, "Scan for full booking details", {
    x: PAGE.width - PAGE.margin - qrSize,
    y: y - qrSize - 14,
    size: 8,
    font: fonts.regular,
    color: COLOR.muted,
  });

  text(page, "BOOKING REFERENCE", { x: PAGE.margin, y: y - 12, size: 9, font: fonts.bold, color: COLOR.muted });
  text(page, booking.reference, { x: PAGE.margin, y: y - 42, size: 28, font: fonts.mono, color: COLOR.ink });
  const statusLine = booking.status === "paid" ? "PAID · Valid ticket" : `${STATUS_LABEL[booking.status].toUpperCase()} · Not valid for entry`;
  text(page, statusLine, { x: PAGE.margin, y: y - 64, size: 11, font: fonts.bold, color: COLOR.status[booking.status] });
  text(page, `Paid by ${booking.payerName} · ${maskPhone(booking.payerPhone)}`, {
    x: PAGE.margin,
    y: y - 84,
    size: 11,
    font: fonts.regular,
    color: COLOR.ink,
  });
  const when = booking.paidAt ? `Paid ${formatDateTime(booking.paidAt)}` : `Created ${formatDateTime(booking.createdAt)}`;
  text(page, `${when} · ${pluralize(booking.attendees.length, "person", "people")}`, {
    x: PAGE.margin,
    y: y - 100,
    size: 10,
    font: fonts.regular,
    color: COLOR.muted,
  });
  y -= qrSize + 40;

  // Starts a new page when the next block will not fit.
  const ensureSpace = (needed: number) => {
    if (y - needed > PAGE.margin + 40) return;
    page = pdf.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - PAGE.margin;
  };

  // People and passes
  y = sectionTitle(page, fonts, "People and passes", y);
  for (const person of booking.attendees) {
    const passes = passesFor(person.id, booking.admissions);
    const passText = passes.allDays
      ? "All-days pass · every night"
      : passes.nights.map(({ day, pass }) => `${formatDay(day)}: ${PASS_LABEL[pass]}`).join("    ");
    const passLines = wrap(passText, fonts.regular, 10, CONTENT_WIDTH);

    ensureSpace(22 + passLines.length * 13);
    text(page, person.name, { x: PAGE.margin, y, size: 11, font: fonts.bold, color: COLOR.ink });
    const nameWidth = fonts.bold.widthOfTextAtSize(safe(person.name), 11);
    text(page, `${person.age}y · ${AGE_GROUP_LABEL[person.ageGroup]}`, {
      x: PAGE.margin + nameWidth + 8,
      y,
      size: 10,
      font: fonts.regular,
      color: COLOR.muted,
    });
    y -= 15;
    for (const line of passLines) {
      text(page, line, { x: PAGE.margin, y, size: 10, font: fonts.regular, color: COLOR.brandDark });
      y -= 13;
    }
    y -= 6;
  }
  if (booking.dandiyaPairs > 0) {
    ensureSpace(20);
    text(page, `Dandiya sticks to collect at the door: ${pluralize(booking.dandiyaPairs, "pair")}`, {
      x: PAGE.margin,
      y,
      size: 10,
      font: fonts.bold,
      color: COLOR.ink,
    });
    y -= 18;
  }

  // Tickets and total
  ensureSpace(60 + booking.lines.length * 30);
  y = sectionTitle(page, fonts, "Tickets", y - 6);
  for (const line of booking.lines) {
    text(page, LINE_LABEL[line.kind], { x: PAGE.margin, y, size: 10.5, font: fonts.bold, color: COLOR.ink });
    const detail = `${line.quantity} x ${formatMoney(line.unitCents)}${line.day ? ` · ${formatDay(line.day)}` : line.kind === "dandiya" ? "" : " · every night"}`;
    text(page, detail, { x: PAGE.margin, y: y - 13, size: 9.5, font: fonts.regular, color: COLOR.muted });
    rightText(page, formatMoney(line.totalCents), PAGE.width - PAGE.margin, y, 10.5, fonts.bold, COLOR.ink);
    y -= 30;
  }
  page.drawLine({ start: { x: PAGE.margin, y: y + 12 }, end: { x: PAGE.width - PAGE.margin, y: y + 12 }, thickness: 1, color: COLOR.line });
  text(page, booking.status === "paid" ? "Total paid" : "Total", { x: PAGE.margin, y: y - 6, size: 12, font: fonts.bold, color: COLOR.ink });
  rightText(page, formatMoney(booking.totalCents), PAGE.width - PAGE.margin, y - 8, 18, fonts.bold, COLOR.ink);

  // Footer on every page
  for (const each of pdf.getPages()) {
    text(each, "Show this ticket at the entrance. Scan the QR code for live booking status.", {
      x: PAGE.margin,
      y: PAGE.margin - 8,
      size: 8.5,
      font: fonts.regular,
      color: COLOR.muted,
    });
  }

  return pdf.save();
}

/** Ruby header band with the festival name. Returns the y where content starts. */
function drawHeader(page: PDFPage, fonts: Fonts): number {
  const height = 118;
  const top = PAGE.height;
  page.drawRectangle({ x: 0, y: top - height, width: PAGE.width, height, color: COLOR.brand });
  text(page, "GARBA BOOKINGS · TICKET", { x: PAGE.margin, y: top - 36, size: 9, font: fonts.bold, color: COLOR.amber });
  text(page, `${FESTIVAL.name} ${FESTIVAL.edition}`, { x: PAGE.margin, y: top - 66, size: 24, font: fonts.bold, color: COLOR.white });
  const first = FESTIVAL.days[0];
  const last = FESTIVAL.days[FESTIVAL.days.length - 1];
  text(page, `${formatDay(first)} - ${formatDay(last)} · ${FESTIVAL.venue}`, {
    x: PAGE.margin,
    y: top - 88,
    size: 11,
    font: fonts.regular,
    color: COLOR.white,
  });
  return top - height - 28;
}

function sectionTitle(page: PDFPage, fonts: Fonts, title: string, y: number): number {
  text(page, title.toUpperCase(), { x: PAGE.margin, y, size: 9, font: fonts.bold, color: COLOR.muted });
  page.drawLine({ start: { x: PAGE.margin, y: y - 6 }, end: { x: PAGE.width - PAGE.margin, y: y - 6 }, thickness: 1, color: COLOR.line });
  return y - 24;
}

type TextOptions = { x: number; y: number; size: number; font: PDFFont; color: RGB };

function text(page: PDFPage, value: string, options: TextOptions) {
  page.drawText(safe(value), options);
}

function rightText(page: PDFPage, value: string, right: number, y: number, size: number, font: PDFFont, color: RGB) {
  const width = font.widthOfTextAtSize(safe(value), size);
  text(page, value, { x: right - width, y, size, font, color });
}

/** Splits text into lines that fit the given width. */
function wrap(value: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = safe(value).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * The built-in PDF fonts only know Western characters. Anything else (for
 * example a name typed in Devanagari) is swapped for "?" instead of crashing.
 */
function safe(value: string): string {
  return value.replace(/[^\x20-\x7E -ÿ•·–—‘’“”…€]/g, "?");
}

function hex(color: string): RGB {
  const n = Number.parseInt(color.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
