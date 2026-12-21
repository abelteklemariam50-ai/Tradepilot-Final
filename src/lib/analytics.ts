import type {
  AnalyticsResult,
  BreakdownRow,
  CalendarDay,
  DailyNote,
  DateRange,
  EquityPoint,
  Insight,
  Tag,
  Trade,
  TradeMetrics,
} from "./types";
import { dateKey, monthKey } from "./trade-math";

export function filterTradesByRange(trades: Trade[], range: DateRange): Trade[] {
  if (!range.from && !range.to) return trades;
  return trades.filter((t) => {
    const day = dateKey(t.exitAt);
    if (range.from && day < range.from) return false;
    if (range.to && day > range.to) return false;
    return true;
  });
}

function round(n: number, digits = 2): number {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}

function safeDivide(a: number, b: number): number {
  return b === 0 ? 0 : a / b;
}

export function computeMetrics(trades: Trade[], initialBalance: number): TradeMetrics {
  const sorted = [...trades].sort((a, b) => +new Date(a.exitAt) - +new Date(b.exitAt));
  const wins = sorted.filter((t) => t.pnl > 0);
  const losses = sorted.filter((t) => t.pnl < 0);
  const breakeven = sorted.filter((t) => t.pnl === 0);
  const grossProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));
  const netPnl = grossProfit - grossLoss;
  const avgWin = safeDivide(grossProfit, wins.length);
  const avgLoss = safeDivide(grossLoss, losses.length);

  // Drawdown on closed-trade equity
  let equity = initialBalance;
  let peak = equity;
  let maxDrawdown = 0;
  let maxDrawdownPct = 0;
  for (const t of sorted) {
    equity += t.pnl;
    if (equity > peak) peak = equity;
    const dd = Math.max(0, peak - equity);
    if (dd > maxDrawdown) maxDrawdown = dd;
    const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
    if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;
  }

  const byDay = new Map<string, number>();
  for (const t of sorted) {
    const k = dateKey(t.exitAt);
    byDay.set(k, (byDay.get(k) ?? 0) + t.pnl);
  }
  let bestDay: { date: string; pnl: number } | null = null;
  let worstDay: { date: string; pnl: number } | null = null;
  for (const [date, pnl] of byDay) {
    if (!bestDay || pnl > bestDay.pnl) bestDay = { date, pnl };
    if (!worstDay || pnl < worstDay.pnl) worstDay = { date, pnl };
  }

  let currentStreak: { count: number; type: "win" | "loss" } | null = null;
  if (sorted.length) {
    const last = sorted[sorted.length - 1];
    const type = last.pnl >= 0 ? "win" : "loss";
    let count = 0;
    for (let i = sorted.length - 1; i >= 0; i--) {
      const isSame = type === "win" ? sorted[i].pnl >= 0 : sorted[i].pnl < 0;
      if (!isSame) break;
      count++;
    }
    currentStreak = { count, type };
  }

  const longTrades = sorted.filter((t) => t.direction === "long");
  const shortTrades = sorted.filter((t) => t.direction === "short");
  const avgDuration =
    sorted.reduce(
      (s, t) => s + Math.max(0, (+new Date(t.exitAt) - +new Date(t.entryAt)) / 60000),
      0,
    ) / Math.max(1, sorted.length);
  const rValues = sorted.map((t) => t.rMultiple).filter((v): v is number => v !== null && Number.isFinite(v));

  return {
    netPnl: round(netPnl),
    grossProfit: round(grossProfit),
    grossLoss: round(grossLoss),
    totalTrades: sorted.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: breakeven.length,
    winRate: round(safeDivide(wins.length, sorted.length) * 100, 1),
    profitFactor: grossLoss > 0 ? round(safeDivide(grossProfit, grossLoss), 2) : grossProfit > 0 ? 99.99 : 0,
    avgWin: round(avgWin),
    avgLoss: round(avgLoss),
    payoffRatio: avgLoss > 0 ? round(safeDivide(avgWin, avgLoss), 2) : 0,
    expectancy: round(safeDivide(netPnl, sorted.length)),
    avgR: round(safeDivide(rValues.reduce((s, v) => s + v, 0), rValues.length), 2),
    totalR: round(rValues.reduce((s, v) => s + v, 0), 2),
    largestWin: round(wins.length ? Math.max(...wins.map((t) => t.pnl)) : 0),
    largestLoss: round(losses.length ? Math.min(...losses.map((t) => t.pnl)) : 0),
    maxDrawdown: round(maxDrawdown),
    maxDrawdownPct: round(maxDrawdownPct, 2),
    avgDurationMinutes: round(avgDuration, 0),
    totalCommission: round(sorted.reduce((s, t) => s + t.commission, 0)),
    totalSwap: round(sorted.reduce((s, t) => s + t.swap, 0)),
    bestDay,
    worstDay,
    currentStreak,
    longPnl: round(longTrades.reduce((s, t) => s + t.pnl, 0)),
    shortPnl: round(shortTrades.reduce((s, t) => s + t.pnl, 0)),
    longWinRate: round(
      safeDivide(longTrades.filter((t) => t.pnl > 0).length, longTrades.length) * 100,
      1,
    ),
    shortWinRate: round(
      safeDivide(shortTrades.filter((t) => t.pnl > 0).length, shortTrades.length) * 100,
      1,
    ),
  };
}

export function computeEquityCurve(
  trades: Trade[],
  initialBalance: number,
  range: DateRange,
): EquityPoint[] {
  if (!trades.length) {
    const today = dateKey(new Date());
    return [
      {
        date: today,
        equity: initialBalance,
        pnl: 0,
        cumulativePnl: 0,
        drawdown: 0,
        drawdownPct: 0,
        tradeCount: 0,
      },
    ];
  }

  const sorted = [...trades].sort((a, b) => +new Date(a.exitAt) - +new Date(b.exitAt));
  const pnlByDay = new Map<string, { pnl: number; count: number }>();
  for (const t of sorted) {
    const k = dateKey(t.exitAt);
    const prev = pnlByDay.get(k) ?? { pnl: 0, count: 0 };
    pnlByDay.set(k, { pnl: prev.pnl + t.pnl, count: prev.count + 1 });
  }

  let start = sorted[0] ? dateKey(sorted[0].exitAt) : dateKey(new Date());
  let end = sorted[sorted.length - 1] ? dateKey(sorted[sorted.length - 1].exitAt) : dateKey(new Date());
  if (range.from && range.from < start) start = range.from;
  if (range.to && range.to > end) end = range.to;

  const dayMs = 86400000;
  const totalDays = Math.max(1, Math.round((+new Date(end) - +new Date(start)) / dayMs) + 1);
  // Cap to ~180 evenly spaced buckets if span is very long
  const step = totalDays > 180 ? Math.ceil(totalDays / 180) : 1;

  const points: EquityPoint[] = [];
  let cumulative = 0;
  let peak = initialBalance;

  for (let offset = 0; offset < totalDays; offset += step) {
    const d = new Date(+new Date(start) + offset * dayMs);
    const k = dateKey(d);
    const dayData = pnlByDay.get(k) ?? { pnl: 0, count: 0 };
    cumulative += dayData.pnl;
    const equity = initialBalance + cumulative;
    if (equity > peak) peak = equity;
    const drawdown = Math.max(0, peak - equity);
    points.push({
      date: k,
      equity: round(equity),
      pnl: round(dayData.pnl),
      cumulativePnl: round(cumulative),
      drawdown: round(drawdown),
      drawdownPct: peak > 0 ? round((drawdown / peak) * 100, 2) : 0,
      tradeCount: dayData.count,
    });
  }
  // Always include final day when stepping skipped it
  const last = points[points.length - 1];
  if (last && last.date !== end && totalDays > 1) {
    const remaining = sorted.filter((t) => {
      const k = dateKey(t.exitAt);
      return k > last.date && k <= end;
    });
    cumulative += remaining.reduce((s, t) => s + t.pnl, 0);
    const equity = initialBalance + cumulative;
    if (equity > peak) peak = equity;
    const drawdown = Math.max(0, peak - equity);
    points.push({
      date: end,
      equity: round(equity),
      pnl: round(remaining.reduce((s, t) => s + t.pnl, 0)),
      cumulativePnl: round(cumulative),
      drawdown: round(drawdown),
      drawdownPct: peak > 0 ? round((drawdown / peak) * 100, 2) : 0,
      tradeCount: remaining.length,
    });
  }
  return points;
}

export function computeDailyPnl(trades: Trade[], dailyNotes: DailyNote[], accountId: number | "all"): CalendarDay[] {
  const noteDays = new Set(
    dailyNotes.filter((n) => accountId === "all" || n.accountId === accountId).map((n) => n.noteDate),
  );
  const map = new Map<string, CalendarDay>();
  for (const t of trades) {
    const k = dateKey(t.exitAt);
    const day = map.get(k) ?? { date: k, pnl: 0, trades: 0, wins: 0, losses: 0, hasNote: noteDays.has(k) };
    day.pnl += t.pnl;
    day.trades += 1;
    if (t.pnl > 0) day.wins += 1;
    else if (t.pnl < 0) day.losses += 1;
    map.set(k, day);
  }
  for (const k of noteDays) {
    if (!map.has(k)) {
      map.set(k, { date: k, pnl: 0, trades: 0, wins: 0, losses: 0, hasNote: true });
    }
  }
  return [...map.values()]
    .map((d) => ({ ...d, pnl: round(d.pnl) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function groupBreakdown(
  trades: Trade[],
  keyFn: (t: Trade) => string,
  colorFn?: (label: string) => string | undefined,
): BreakdownRow[] {
  const map = new Map<string, Trade[]>();
  for (const t of trades) {
    const k = keyFn(t);
    const arr = map.get(k) ?? [];
    arr.push(t);
    map.set(k, arr);
  }
  return [...map.entries()]
    .map(([label, list]) => {
      const pnl = list.reduce((s, t) => s + t.pnl, 0);
      const winners = list.filter((t) => t.pnl > 0).length;
      const rVals = list.map((t) => t.rMultiple).filter((v): v is number => v !== null);
      return {
        label,
        trades: list.length,
        pnl: round(pnl),
        winRate: round(safeDivide(winners, list.length) * 100, 1),
        avgR: round(safeDivide(rVals.reduce((s, v) => s + v, 0), rVals.length), 2),
        color: colorFn?.(label),
      };
    })
    .sort((a, b) => b.pnl - a.pnl);
}

export function getSessionLabel(entryAt: string): string {
  const hour = new Date(entryAt).getUTCHours();
  if (hour < 6) return "Asia";
  if (hour < 12) return "London";
  if (hour < 18) return "New York";
  return "Late NY";
}

function buildInsights(
  trades: Trade[],
  metrics: TradeMetrics,
  bySymbol: BreakdownRow[],
  byTag: BreakdownRow[],
  dailyNotes: DailyNote[],
  tags: Tag[],
): Insight[] {
  const insights: Insight[] = [];
  if (trades.length < 5) return insights;

  const tagById = new Map(tags.map((t) => [t.id, t]));
  const tagTrades = new Map<number, Trade[]>();
  for (const t of trades) {
    for (const id of t.tagIds) {
      const arr = tagTrades.get(id) ?? [];
      arr.push(t);
      tagTrades.set(id, arr);
    }
  }

  const strategyRows = [...tagTrades.entries()]
    .filter(([id]) => tagById.get(id)?.group === "strategy")
    .map(([id, list]) => ({
      name: tagById.get(id)!.name,
      pnl: list.reduce((s, t) => s + t.pnl, 0),
      trades: list.length,
      winRate: (list.filter((t) => t.pnl > 0).length / list.length) * 100,
    }))
    .sort((a, b) => b.pnl - a.pnl);

  const mistakeRows = [...tagTrades.entries()]
    .filter(([id]) => tagById.get(id)?.group === "mistake")
    .map(([id, list]) => ({
      name: tagById.get(id)!.name,
      pnl: list.reduce((s, t) => s + t.pnl, 0),
      trades: list.length,
    }))
    .sort((a, b) => a.pnl - b.pnl);

  if (strategyRows.length >= 2) {
    const best = strategyRows[0];
    if (best.pnl > 0) {
      insights.push({
        id: "best-strategy",
        title: `${best.name} is carrying your edge`,
        body: `Generated ${Math.round(best.pnl).toLocaleString()} across ${best.trades} trades with a ${best.winRate.toFixed(0)}% win rate. Consider allocating more of your session to this setup.`,
        tone: "positive",
      });
    }
  }

  if (mistakeRows.length && mistakeRows[0].pnl < 0) {
    const m = mistakeRows[0];
    insights.push({
      id: "top-mistake",
      title: `${m.name} is your costliest pattern`,
      body: `Trades tagged "${m.name}" gave back ${Math.abs(Math.round(m.pnl)).toLocaleString()} over ${m.trades} occurrences. A pre-trade checklist targeting this could protect your capital.`,
      tone: "negative",
    });
  }

  if (bySymbol.length && bySymbol[0].pnl > 0) {
    const s = bySymbol[0];
    insights.push({
      id: "top-symbol",
      title: `${s.label} leads by net P&L`,
      body: `${s.trades} trades, ${s.winRate.toFixed(0)}% win rate, ${s.pnl > 0 ? "+" : ""}${Math.round(s.pnl).toLocaleString()} net. Your strongest instrument in this period.`,
      tone: "positive",
    });
  }

  if (metrics.profitFactor > 0 && metrics.profitFactor < 1) {
    insights.push({
      id: "profit-factor",
      title: "Profit factor below 1.0",
      body: `Your payoff ratio is ${metrics.payoffRatio.toFixed(2)} with a profit factor below 1. Tighten entries or cut losing positions earlier before increasing size.`,
      tone: "negative",
    });
  } else if (metrics.profitFactor >= 1.5) {
    insights.push({
      id: "profit-factor-strong",
      title: "Healthy payoff asymmetry",
      body: `Profit factor of ${metrics.profitFactor.toFixed(2)} with an average win ${metrics.payoffRatio.toFixed(2)}× your average loss. Stay disciplined about keeping winners running.`,
      tone: "positive",
    });
  }

  if (Math.abs(metrics.longPnl - metrics.shortPnl) > Math.max(100, Math.abs(metrics.netPnl) * 0.6)) {
    const side = metrics.longPnl > metrics.shortPnl ? "long" : "short";
    const pnl = side === "long" ? metrics.longPnl : metrics.shortPnl;
    insights.push({
      id: "direction-bias",
      title: `Clear edge on the ${side.toUpperCase()} side`,
      body: `${side === "long" ? "Long" : "Short"} trades produced ${Math.round(pnl).toLocaleString()} vs ${Math.round((side === "long" ? metrics.shortPnl : metrics.longPnl)).toLocaleString()} on the opposite side. Review whether the asymmetry is intentional.`,
      tone: pnl > 0 ? "positive" : "neutral",
    });
  }

  if (metrics.maxDrawdownPct >= 5) {
    insights.push({
      id: "drawdown",
      title: `Drawdown reached ${metrics.maxDrawdownPct.toFixed(1)}%`,
      body: `Peak-to-trough decline of ${Math.round(metrics.maxDrawdown).toLocaleString()}. Setting a daily loss limit and reducing size after two consecutive losses can smooth the curve.`,
      tone: "negative",
    });
  }

  if (metrics.totalCommission > Math.abs(metrics.netPnl) * 0.15 && metrics.totalCommission > 20) {
    insights.push({
      id: "costs",
      title: "Trading costs are meaningful",
      body: `Commissions and swaps total ${Math.round(metrics.totalCommission + metrics.totalSwap).toLocaleString()} across ${metrics.totalTrades} trades. Fewer, higher-conviction entries could improve net returns.`,
      tone: "neutral",
    });
  }

  if (dailyNotes.length >= 3) {
    const high = dailyNotes.filter((n) => n.mindsetRating >= 4);
    const low = dailyNotes.filter((n) => n.mindsetRating <= 2);
    if (high.length && low.length) {
      insights.push({
        id: "mindset",
        title: "Mindset and execution are linked",
        body: `You logged ${high.length} high-focus days and ${low.length} low-focus days. Revisit your best-session notes before your next trading day to reproduce the conditions.`,
        tone: "neutral",
      });
    }
  }

  return insights.slice(0, 6);
}

export function computeAnalytics(input: {
  trades: Trade[];
  dailyNotes: DailyNote[];
  tags: Tag[];
  initialBalance: number;
  accountId: number | "all";
  range: DateRange;
}): AnalyticsResult {
  const { trades, dailyNotes, tags, initialBalance, accountId, range } = input;
  const metrics = computeMetrics(trades, initialBalance);
  const equityCurve = computeEquityCurve(trades, initialBalance, range);
  const dailyPnl = computeDailyPnl(trades, dailyNotes, accountId);
  const bySymbol = groupBreakdown(trades, (t) => t.symbol);
  const byTag = groupBreakdown(
    trades.flatMap((t) =>
      t.tagIds.map((id) => ({ ...t, _tagId: id })),
    ),
    (t) => {
      const tag = tags.find((x) => x.id === (t as Trade & { _tagId: number })._tagId);
      return tag?.name ?? "Untagged";
    },
    (label) => tags.find((x) => x.name === label)?.color,
  );
  const byDirection = groupBreakdown(trades, (t) => (t.direction === "long" ? "Long" : "Short"));
  const bySession = groupBreakdown(trades, (t) => getSessionLabel(t.entryAt));
  const byMonth = groupBreakdown(trades, (t) => monthKey(t.exitAt)).sort((a, b) =>
    a.label.localeCompare(b.label),
  );

  const bucketDefs = [
    { label: "< -2R", min: -Infinity, max: -2 },
    { label: "-2 to -1R", min: -2, max: -1 },
    { label: "-1 to 0R", min: -1, max: 0 },
    { label: "0 to 1R", min: 0, max: 1 },
    { label: "1 to 2R", min: 1, max: 2 },
    { label: "2 to 3R", min: 2, max: 3 },
    { label: "> 3R", min: 3, max: Infinity },
  ];
  const rBuckets = bucketDefs.map((b) => ({
    label: b.label,
    count: trades.filter((t) => {
      const r = t.rMultiple;
      if (r === null || r === undefined) return false;
      return r >= b.min && r < b.max;
    }).length,
  }));

  const insights = buildInsights(trades, metrics, bySymbol, byTag, dailyNotes, tags);

  return {
    metrics,
    equityCurve,
    dailyPnl,
    bySymbol,
    byTag,
    byDirection,
    bySession,
    byMonth,
    rBuckets,
    insights,
  };
}
