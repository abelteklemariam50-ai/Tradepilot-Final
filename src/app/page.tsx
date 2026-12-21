import { computeAnalytics } from "@/lib/analytics";
import { ensureSeeded } from "@/lib/seed";
import { loadWorkspace } from "@/lib/workspace";
import { LandingPage, type LandingSnapshot } from "@/components/LandingPage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeeded();
  const data = await loadWorkspace();

  const initialBalance = data.accounts.reduce((sum, a) => sum + a.initialBalance, 0);
  const analytics = computeAnalytics({
    trades: data.trades,
    dailyNotes: data.dailyNotes,
    tags: data.tags,
    initialBalance,
    accountId: "all",
    range: { key: "all", from: null, to: null },
  });

  const tagById = new Map(data.tags.map((t) => [t.id, t]));
  const currentEquity = analytics.equityCurve.length
    ? analytics.equityCurve[analytics.equityCurve.length - 1].equity
    : initialBalance;

  const latestActiveDay = [...analytics.dailyPnl]
    .filter((d) => d.trades > 0)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const defaultMonth = latestActiveDay
    ? latestActiveDay.date.slice(0, 7)
    : new Date().toISOString().slice(0, 7);

  const recentTrades = [...data.trades]
    .sort((a, b) => +new Date(b.entryAt) - +new Date(a.entryAt))
    .slice(0, 7)
    .map((t) => ({
      id: t.id,
      symbol: t.symbol,
      direction: t.direction,
      entryAt: t.entryAt,
      entryPrice: t.entryPrice,
      exitPrice: t.exitPrice,
      pnl: t.pnl,
      rMultiple: t.rMultiple,
      rating: t.rating,
      tags: t.tagIds
        .map((id) => tagById.get(id))
        .filter((tag): tag is NonNullable<typeof tag> => Boolean(tag))
        .map((tag) => ({ name: tag.name, color: tag.color })),
    }));

  const sampleNoteRow = data.dailyNotes[0] ?? null;

  const snapshot: LandingSnapshot = {
    initialBalance,
    currentEquity,
    netPnl: analytics.metrics.netPnl,
    winRate: analytics.metrics.winRate,
    profitFactor: analytics.metrics.profitFactor,
    maxDrawdown: analytics.metrics.maxDrawdown,
    maxDrawdownPct: analytics.metrics.maxDrawdownPct,
    totalTrades: analytics.metrics.totalTrades,
    wins: analytics.metrics.wins,
    losses: analytics.metrics.losses,
    avgR: analytics.metrics.avgR,
    accountCount: data.accounts.length,
    noteCount: data.dailyNotes.length,
    tagCount: data.tags.length,
    equityCurve: analytics.equityCurve,
    dailyPnl: analytics.dailyPnl,
    defaultMonth,
    byTag: analytics.byTag,
    bySymbol: analytics.bySymbol,
    recentTrades,
    sampleNote: sampleNoteRow
      ? {
          noteDate: sampleNoteRow.noteDate,
          mood: sampleNoteRow.mood,
          mindsetRating: sampleNoteRow.mindsetRating,
          content: sampleNoteRow.content,
          lessons: sampleNoteRow.lessons,
        }
      : null,
    insights: analytics.insights,
  };

  return <LandingPage snapshot={snapshot} />;
}
