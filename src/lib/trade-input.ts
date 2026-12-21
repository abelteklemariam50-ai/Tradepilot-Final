import { calculatePnl, calculateRMultiple } from "./trade-math";
import type { TradeDirection } from "./types";

export interface ParsedTrade {
  accountId: number;
  symbol: string;
  direction: TradeDirection;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  lotSize: number;
  entryAt: Date;
  exitAt: Date;
  commission: number;
  swap: number;
  pnl: number;
  rMultiple: number | null;
  notes: string;
  screenshot: string | null;
  rating: number | null;
  status: string;
  tagIds: number[];
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function parseTradePayload(body: Record<string, unknown>, defaultAccountId: number): ParsedTrade {
  const symbol = String(body.symbol ?? "").trim().toUpperCase();
  if (!symbol) throw new Error("Symbol is required");
  const direction: TradeDirection = body.direction === "short" ? "short" : "long";
  const entryPrice = asNumber(body.entryPrice);
  const exitPrice = asNumber(body.exitPrice);
  if (entryPrice <= 0 || exitPrice <= 0) throw new Error("Valid entry and exit prices are required");
  const lotSize = Math.max(0.0001, asNumber(body.lotSize, 0.1));
  const stopLoss = asNullableNumber(body.stopLoss);
  const takeProfit = asNullableNumber(body.takeProfit);
  const commission = asNumber(body.commission, 0);
  const swap = asNumber(body.swap, 0);
  const entryAt = new Date(String(body.entryAt ?? new Date().toISOString()));
  const exitAt = new Date(String(body.exitAt ?? entryAt.toISOString()));
  if (Number.isNaN(+entryAt) || Number.isNaN(+exitAt)) throw new Error("Invalid trade dates");

  const computedPnl = calculatePnl({
    entryPrice,
    exitPrice,
    lotSize,
    direction,
    symbol,
    commission,
    swap,
  });
  const pnl =
    body.pnl !== undefined && body.pnl !== null && body.pnl !== "" && body.manualPnl === true
      ? asNumber(body.pnl, computedPnl)
      : computedPnl;
  const rMultiple = calculateRMultiple({
    entryPrice,
    exitPrice,
    stopLoss,
    lotSize,
    direction,
    symbol,
    pnl,
  });

  const ratingVal = body.rating === null || body.rating === "" ? null : Math.round(asNumber(body.rating, 0));
  const rating = ratingVal !== null && ratingVal >= 1 && ratingVal <= 5 ? ratingVal : null;
  const screenshot =
    typeof body.screenshot === "string" && body.screenshot.startsWith("data:image/")
      ? body.screenshot.slice(0, 2000000)
      : null;

  const tagIds = Array.isArray(body.tagIds)
    ? [...new Set(body.tagIds.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0))]
    : [];

  return {
    accountId: Number(body.accountId) || defaultAccountId,
    symbol,
    direction,
    entryPrice,
    exitPrice,
    stopLoss,
    takeProfit,
    lotSize,
    entryAt,
    exitAt: +exitAt < +entryAt ? entryAt : exitAt,
    commission,
    swap,
    pnl: Number(pnl.toFixed(2)),
    rMultiple: rMultiple === null ? null : Number(rMultiple.toFixed(2)),
    notes: String(body.notes ?? "").slice(0, 30000),
    screenshot,
    rating,
    status: "closed",
    tagIds,
  };
}
