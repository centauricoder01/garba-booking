import { formatDay, formatMoney } from "@/lib/format";
import { LINE_LABEL } from "@/lib/labels";
import type { QuoteLine } from "@/lib/pricing/engine";

/** The itemised list of tickets, used in the live summary and on receipts. */
export function TicketLines({ lines }: { lines: readonly QuoteLine[] }) {
  return (
    <ul className="divide-y divide-stone-100">
      {lines.map((line) => (
        <li key={`${line.kind}-${line.day ?? "all"}`} className="flex items-start justify-between gap-4 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-stone-800">{LINE_LABEL[line.kind]}</p>
            <p className="text-[13px] text-stone-500">
              {line.quantity} × {formatMoney(line.unitCents)}
              {line.day && <> · {formatDay(line.day)}</>}
              {!line.day && line.kind !== "dandiya" && <> · every night</>}
            </p>
          </div>
          <p className="text-sm font-semibold text-stone-900 tabular-nums">{formatMoney(line.totalCents)}</p>
        </li>
      ))}
    </ul>
  );
}
