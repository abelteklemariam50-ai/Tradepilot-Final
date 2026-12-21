import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { trades } from "@/db/schema";
import { dateKey } from "@/lib/trade-math";

export const dynamic = "force-dynamic";

function escapeCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const accountId = Number(url.searchParams.get("accountId"));
    const where = Number.isInteger(accountId) && accountId > 0 ? eq(trades.accountId, accountId) : undefined;
    const rows = await db.select().from(trades).where(where).orderBy(desc(trades.entryAt));
    const header = [
      "ID", "Symbol", "Direction", "Entry Price", "Exit Price", "Stop Loss", "Take Profit",
      "Lot Size", "Entry At", "Exit At", "Commission", "Swap", "P&L", "R Multiple", "Rating", "Notes",
    ];
    const lines = [header.join(",")];
    for (const t of rows) {
      lines.push(
        [
          t.id, t.symbol, t.direction, t.entryPrice, t.exitPrice, t.stopLoss, t.takeProfit,
          t.lotSize, t.entryAt.toISOString(), t.exitAt.toISOString(), t.commission, t.swap,
          t.pnl, t.rMultiple, t.rating, t.notes,
        ]
          .map(escapeCell)
          .join(","),
      );
    }
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tradepilot-trades-${dateKey(new Date())}.csv"`,
      },
    });
  } catch (error) {
    console.error("csv export failed", error);
    return Response.json({ error: "Failed to export CSV" }, { status: 500 });
  }
}
