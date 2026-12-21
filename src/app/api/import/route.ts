import { asc } from "drizzle-orm";
import { db } from "@/db";
import { accounts, trades } from "@/db/schema";
import { parseTradePayload } from "@/lib/trade-input";
import type { TradeDirection } from "@/lib/types";

export const dynamic = "force-dynamic";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === "," || ch === ";") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

function fieldValue(record: Record<string, string>, keys: string[]): string | undefined {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== "") return record[key];
  }
  return undefined;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const csv = String(body.csv ?? "");
    if (!csv.trim()) return Response.json({ error: "CSV file is empty" }, { status: 400 });
    const accountId = Number(body.accountId) || undefined;
    const [firstAccount] = await db.select({ id: accounts.id }).from(accounts).orderBy(asc(accounts.id)).limit(1);
    const targetAccountId = accountId ?? firstAccount?.id;
    if (!targetAccountId) return Response.json({ error: "Create an account first" }, { status: 400 });

    const rows = parseCsv(csv);
    if (rows.length < 2) return Response.json({ error: "CSV needs a header and at least one row" }, { status: 400 });
    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
    const indices = new Map<string, number>();
    headers.forEach((h, i) => indices.set(h, i));
    const get = (cells: string[], keys: string[]) => {
      for (const key of keys) {
        const idx = indices.get(key.replace(/[^a-z0-9]/g, "").toLowerCase());
        if (idx !== undefined && cells[idx] !== undefined && cells[idx] !== "") return cells[idx];
      }
      return undefined;
    };

    const imported = [];
    const errors: string[] = [];
    for (let i = 1; i < rows.length; i++) {
      const cells = rows[i];
      try {
        const symbol = get(cells, ["symbol", "pair", "instrument", "market"]);
        const entry = Number(get(cells, ["entryprice", "entry", "openprice", "open"]));
        const exit = Number(get(cells, ["exitprice", "exit", "closeprice", "close"]));
        if (!symbol || !Number.isFinite(entry) || !Number.isFinite(exit)) {
          throw new Error("Missing symbol or prices");
        }
        const rawDir = String(get(cells, ["direction", "type", "side"]) ?? "long").toLowerCase();
        const direction: TradeDirection = rawDir.includes("short") || rawDir.includes("sell") ? "short" : "long";
        const entryAtRaw = get(cells, ["entryat", "entrytime", "opentime", "time", "date"]);
        const exitAtRaw = get(cells, ["exitat", "exittime", "closetime", "closedate"]);
        const entryAt = entryAtRaw ? new Date(entryAtRaw.replace(" ", "T")) : new Date();
        const exitAt = exitAtRaw ? new Date(exitAtRaw.replace(" ", "T")) : new Date(entryAt.getTime() + 30 * 60000);
        const parsed = parseTradePayload(
          {
            accountId: targetAccountId,
            symbol,
            direction,
            entryPrice: entry,
            exitPrice: exit,
            stopLoss: get(cells, ["stoploss", "sl", "initialsl"]),
            takeProfit: get(cells, ["takeprofit", "tp"]),
            lotSize: get(cells, ["lotsize", "size", "volume", "lots", "qty", "quantity"]) ?? 0.1,
            entryAt: entryAt.toISOString(),
            exitAt: exitAt.toISOString(),
            commission: get(cells, ["commission", "comm", "fee"]) ?? 0,
            swap: get(cells, ["swap", "financing"]) ?? 0,
            notes: get(cells, ["notes", "comment", "note", "description"]) ?? "",
          },
          targetAccountId,
        );
        const { tagIds: _ignored, ...row } = parsed;
        const [created] = await db.insert(trades).values(row).returning({ id: trades.id });
        imported.push(created.id);
      } catch (err) {
        errors.push(`Row ${i + 1}: ${err instanceof Error ? err.message : "invalid row"}`);
      }
    }
    return Response.json({ imported: imported.length, errors: errors.slice(0, 10) });
  } catch (error) {
    console.error("csv import failed", error);
    return Response.json({ error: "Failed to import CSV" }, { status: 500 });
  }
}
