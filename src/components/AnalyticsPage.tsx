"use client";

import { useMemo, useState } from "react";
import { Activity, ArrowDownRight, BarChart3, Lightbulb, Sparkles, Target, TrendingUp } from "lucide-react";
import { computeAnalytics, filterTradesByRange } from "@/lib/analytics";
import { formatMoney, formatPercent, formatSignedMoney } from "@/lib/trade-math";
import type { DateRange, WorkspaceData } from "@/lib/types";
import { EquityChart, HorizontalBreakdown, PnlBarChart, RDistribution, WinRateDonut } from "./charts";
import { RangePicker } from "./Dashboard";
import { Panel, PanelHeader, PnlText, Segmented } from "./ui";

export function AnalyticsPage({
  data,
  accountId,
  range,
  onRangeChange,
}: {
  data: WorkspaceData;
  accountId: number | "all";
  range: DateRange;
  onRangeChange: (r: DateRange) => void;
}) {
  const [chartMode, setChartMode] = useState<"equity" | "drawdown">("equity");
  const [breakdownMode, setBreakdownMode] = useState<"tags" | "symbols">("tags");
  const currency =
    accountId === "all" ? "USD" : data.accounts.find((a) => a.id === accountId)?.currency ?? "USD";
  const initialBalance = useMemo(
    () =>
      accountId === "all"
        ? data.accounts.reduce((s, a) => s + a.initialBalance, 0)
        : data.accounts.find((a) => a.id === accountId)?.initialBalance ?? 0,
    [data.accounts, accountId],
  );
  const accountTrades = useMemo(
    () => data.trades.filter((t) => accountId === "all" || t.accountId === accountId),
    [data.trades, accountId],
  );
  const trades = useMemo(() => filterTradesByRange(accountTrades, range), [accountTrades, range]);
  const notes = useMemo(
    () => data.dailyNotes.filter((n) => accountId === "all" || n.accountId === accountId),
    [data.dailyNotes, accountId],
  );
  const analytics = useMemo(
    () => computeAnalytics({ trades, dailyNotes: notes, tags: data.tags, initialBalance, accountId, range }),
    [trades, notes, data.tags, initialBalance, accountId, range],
  );
  const m = analytics.metrics;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Analytics & Reports</h1>
          <p className="mt-1 text-xs text-[#7c8ba6]">
            Deep-dive into your risk, consistency, and the setups driving your results.
          </p>
        </div>
        <RangePicker range={range} onChange={onRangeChange} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricTile label="Net P&L" value={<PnlText value={m.netPnl} currency={currency} className="text-base" />} sub={`${m.totalR >= 0 ? "+" : ""}${m.totalR.toFixed(1)}R total`} />
        <MetricTile label="Profit factor" value={m.profitFactor >= 99 ? "∞" : m.profitFactor.toFixed(2)} sub={`Payoff ${m.payoffRatio.toFixed(2)}`} />
        <MetricTile label="Expectancy" value={formatSignedMoney(m.expectancy, currency)} sub="per trade" />
        <MetricTile label="Average R" value={`${m.avgR >= 0 ? "+" : ""}${m.avgR.toFixed(2)}R`} sub={`${m.totalTrades} closed`} />
        <MetricTile label="Max drawdown" value={`-${formatMoney(m.maxDrawdown, currency, true)}`} sub={`${m.maxDrawdownPct.toFixed(2)}%`} negative />
        <MetricTile label="Win rate" value={formatPercent(m.winRate)} sub={`${m.wins}W · ${m.losses}L`} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader
            title={chartMode === "equity" ? "Equity & cumulative P&L" : "Drawdown profile"}
            subtitle="Closed-trade equity, including drawdowns between wins"
            action={<Segmented value={chartMode} onChange={setChartMode} options={[{ value: "equity", label: "Equity" }, { value: "drawdown", label: "Drawdown" }]} />}
            icon={<TrendingUp size={16} />}
          />
          <EquityChart points={analytics.equityCurve} currency={currency} mode={chartMode} />
        </Panel>
        <Panel>
          <PanelHeader title="Outcome balance" subtitle="Wins, losses and breakeven trades" icon={<Target size={16} />} />
          <div className="flex flex-col items-center">
            <WinRateDonut wins={m.wins} losses={m.losses} breakeven={m.breakeven} />
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs">
              <DetailRow label="Avg win" value={formatMoney(m.avgWin, currency)} tone="positive" />
              <DetailRow label="Avg loss" value={`-${formatMoney(m.avgLoss, currency)}`} tone="negative" />
              <DetailRow label="Largest win" value={formatSignedMoney(m.largestWin, currency)} tone="positive" />
              <DetailRow label="Largest loss" value={formatSignedMoney(m.largestLoss, currency)} tone="negative" />
              <DetailRow label="Payoff ratio" value={`${m.payoffRatio.toFixed(2)}×`} />
              <DetailRow label="Avg hold" value={`${Math.round(m.avgDurationMinutes)}m`} />
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Monthly P&L" subtitle="Profit and loss by calendar month" icon={<BarChart3 size={16} />} />
          <PnlBarChart rows={analytics.byMonth.map((b) => ({ label: b.label, value: b.pnl }))} currency={currency} height={210} />
        </Panel>
        <Panel>
          <PanelHeader title="R-multiple distribution" subtitle="How often you hit each risk-adjusted return" icon={<Activity size={16} />} />
          <RDistribution buckets={analytics.rBuckets} />
          <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-[#1e2a3f] pt-3 text-[11px] text-[#7c8ba6]">
            <span>Green = positive R</span>
            <span>Red = negative R</span>
            <span>Avg R: <strong className={m.avgR >= 0 ? "text-emerald-400" : "text-rose-400"}>{m.avgR >= 0 ? "+" : ""}{m.avgR.toFixed(2)}R</strong></span>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel>
          <PanelHeader
            title="Performance by setup & tag"
            subtitle="Which labels make or lose money"
            action={<Segmented size="xs" value={breakdownMode} onChange={setBreakdownMode} options={[{ value: "tags", label: "Tags" }, { value: "symbols", label: "Symbols" }]} />}
            icon={<Sparkles size={16} />}
          />
          <HorizontalBreakdown rows={breakdownMode === "tags" ? analytics.byTag : analytics.bySymbol} currency={currency} maxRows={10} />
        </Panel>
        <Panel>
          <PanelHeader title="Trading session" subtitle="Performance by UTC session" icon={<Activity size={16} />} />
          <HorizontalBreakdown rows={analytics.bySession} currency={currency} maxRows={8} />
          <div className="mt-5 border-t border-[#1e2a3f] pt-4">
            <PanelHeader title="Direction edge" subtitle="Long vs short breakdown" />
            <HorizontalBreakdown rows={analytics.byDirection} currency={currency} maxRows={2} />
          </div>
        </Panel>
        <Panel>
          <PanelHeader title="TradePilot insights" subtitle="Rule-based observations from your journal" icon={<Lightbulb size={16} />} />
          {analytics.insights.length ? (
            <div className="space-y-2.5">
              {analytics.insights.map((insight) => (
                <div
                  key={insight.id}
                  className={`rounded-lg border px-3.5 py-3 ${
                    insight.tone === "positive"
                      ? "border-emerald-500/20 bg-emerald-500/[0.05]"
                      : insight.tone === "negative"
                        ? "border-rose-500/20 bg-rose-500/[0.05]"
                        : "border-sky-500/20 bg-sky-500/[0.05]"
                  }`}
                >
                  <div className="text-xs font-semibold text-[#e8eef8]">{insight.title}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8fa0bc]">{insight.body}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-[#5c6b86]">Log more tagged trades to unlock insights.</p>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Risk & execution detail" subtitle="Everything behind the headline numbers" icon={<ArrowDownRight size={16} />} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DetailRow label="Gross profit" value={formatSignedMoney(m.grossProfit, currency)} tone="positive" box />
          <DetailRow label="Gross loss" value={formatSignedMoney(-m.grossLoss, currency)} tone="negative" box />
          <DetailRow label="Commissions" value={formatMoney(m.totalCommission, currency)} box />
          <DetailRow label="Swaps / financing" value={formatMoney(m.totalSwap, currency)} box />
          <DetailRow label="Long P&L" value={formatSignedMoney(m.longPnl, currency)} tone={m.longPnl >= 0 ? "positive" : "negative"} box />
          <DetailRow label="Short P&L" value={formatSignedMoney(m.shortPnl, currency)} tone={m.shortPnl >= 0 ? "positive" : "negative"} box />
          <DetailRow label="Long win rate" value={`${m.longWinRate.toFixed(1)}%`} box />
          <DetailRow label="Short win rate" value={`${m.shortWinRate.toFixed(1)}%`} box />
          <DetailRow label="Best day" value={m.bestDay ? `${m.bestDay.date.slice(5)} · ${formatSignedMoney(m.bestDay.pnl, currency)}` : "—"} box />
          <DetailRow label="Worst day" value={m.worstDay ? `${m.worstDay.date.slice(5)} · ${formatSignedMoney(m.worstDay.pnl, currency)}` : "—"} box />
          <DetailRow label="Current streak" value={m.currentStreak ? `${m.currentStreak.count} ${m.currentStreak.type === "win" ? "wins" : "losses"}` : "—"} box />
          <DetailRow label="Breakeven trades" value={String(m.breakeven)} box />
        </div>
      </Panel>
    </div>
  );
}

function MetricTile({
  label,
  value,
  sub,
  negative = false,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  negative?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#1e2a3f] bg-[#101827] px-3.5 py-3">
      <div className="text-[10px] uppercase tracking-wider text-[#64748b]">{label}</div>
      <div className={`tabular mt-1 text-lg font-bold ${negative ? "text-rose-300" : "text-[#e8eef8]"}`}>{value}</div>
      {sub ? <div className="mt-0.5 text-[10px] text-[#64748b]">{sub}</div> : null}
    </div>
  );
}

function DetailRow({
  label,
  value,
  tone,
  box = false,
}: {
  label: string;
  value: string;
  tone?: "positive" | "negative";
  box?: boolean;
}) {
  const cls = tone === "positive" ? "text-emerald-400" : tone === "negative" ? "text-rose-400" : "text-[#dbe4f3]";
  if (box) {
    return (
      <div className="rounded-lg border border-[#1c2940] bg-[#0c1321] px-3 py-2">
        <div className="text-[10px] uppercase tracking-wider text-[#64748b]">{label}</div>
        <div className={`tabular mt-1 text-sm font-semibold ${cls}`}>{value}</div>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#7c8ba6]">{label}</span>
      <span className={`tabular font-semibold ${cls}`}>{value}</span>
    </div>
  );
}
