import { requireUser } from "@/lib/auth/current-user";
import { isFestivalDay } from "@/lib/festival";
import { PASS_LABEL } from "@/lib/labels";
import { AGE_GROUP_LABEL } from "@/lib/pricing/prices";
import { getDoorList } from "@/server/queries";

/** Downloads one night's door list as a spreadsheet-friendly CSV file. */
export async function GET(request: Request) {
  await requireUser("admin");

  const day = new URL(request.url).searchParams.get("day") ?? "";
  if (!isFestivalDay(day)) {
    return new Response("Unknown festival day", { status: 400 });
  }

  const rows = await getDoorList(day);
  const header = ["Reference", "Name", "Age", "Group", "Pass", "Payer", "Phone", "Dandiya pairs (booking)", "Checked in at"];
  const lines = rows.map((row) => [
    row.reference,
    row.attendeeName,
    String(row.age),
    AGE_GROUP_LABEL[row.ageGroup],
    PASS_LABEL[row.pass],
    row.payerName,
    row.payerPhone,
    String(row.dandiyaPairs),
    row.checkedInAt?.toISOString() ?? "",
  ]);

  const csv = [header, ...lines].map((cells) => cells.map(csvCell).join(",")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="door-list-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Quotes a value for CSV, and stops spreadsheet apps from running text as a formula. */
function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
