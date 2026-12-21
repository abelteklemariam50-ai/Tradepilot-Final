import type { TradeDirection } from "./types";

export function symbolMultiplier(symbol: string): number {
  const s = symbol.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.startsWith("XAU")) return 100;
  if (s.startsWith("XAG")) return 5000;
  if (s.startsWith("BTC")) return 1;
  if (s.startsWith("ETH")) return 10;
  if (s.startsWith("US100") || s.startsWith("NAS") || s.startsWith("US30") || s.startsWith("US500") || s.startsWith("SPX")) {
    return 1;
  }
  const forex = /^(EUR|GBP|USD|AUD|NZD|CAD|CHF)(EUR|GBP|USD|AUD|NZD|CAD|CHF)$/;
  if (forex.test(s)) {
    if (s.endsWith("JPY")) return 1000;
    return 100000;
  }
  return 100;
}

export function calculateGrossPnl(
  entryPrice: number,
  exitPrice: number,
  lotSize: number,
  direction: TradeDirection,
  symbol: string,
): number {
  const diff = direction === "long" ? exitPrice - entryPrice : entryPrice - exitPrice;
  return diff * lotSize * symbolMultiplier(symbol);
}

export function calculatePnl(input: {
  entryPrice: number;
  exitPrice: number;
  lotSize: number;
  direction: TradeDirection;
  symbol: string;
  commission?: number;
  swap?: number;
}): number {
  return (
    calculateGrossPnl(
      input.entryPrice,
      input.exitPrice,
      input.lotSize,
      input.direction,
      input.symbol,
    ) -
    (input.commission ?? 0) +
    (input.swap ?? 0)
  );
}

export function calculateRMultiple(input: {
  entryPrice: number;
  exitPrice: number;
  stopLoss?: number | null;
  lotSize: number;
  direction: TradeDirection;
  symbol: string;
  pnl?: number;
  commission?: number;
  swap?: number;
}): number | null {
  if (!input.stopLoss || input.stopLoss <= 0) return null;
  const riskDistance =
    input.direction === "long"
      ? input.entryPrice - input.stopLoss
      : input.stopLoss - input.entryPrice;
  if (riskDistance <= 0) return null;
  const riskAmount = riskDistance * input.lotSize * symbolMultiplier(input.symbol);
  if (riskAmount <= 0) return null;
  const pnl =
    input.pnl ??
    calculatePnl({
      entryPrice: input.entryPrice,
      exitPrice: input.exitPrice,
      lotSize: input.lotSize,
      direction: input.direction,
      symbol: input.symbol,
      commission: input.commission,
      swap: input.swap,
    });
  return pnl / riskAmount;
}

export function dateKey(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toISOString().slice(0, 10);
}

export function monthKey(value: Date | string): string {
  return dateKey(value).slice(0, 7);
}

export function formatMoney(value: number, currency = "USD", compact = false): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const symbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "";
  if (compact && abs >= 1000000) return `${sign}${symbol}${(abs / 1000000).toFixed(2)}M`;
  if (compact && abs >= 10000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${symbol}${abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatSignedMoney(value: number, currency = "USD"): string {
  return `${value > 0 ? "+" : ""}${formatMoney(value, currency)}`;
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

export function formatPrice(value: number): string {
  if (value >= 1000) return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
  if (value >= 10) return value.toFixed(2);
  return value.toFixed(value >= 1 ? 4 : 5);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours < 24) return mins ? `${hours}h ${mins}m` : `${hours}h`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}
