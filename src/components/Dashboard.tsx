"use client";

import { useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays,
  Flame, Lightbulb, Plus, Sparkles, Target, TrendingUp, Wallet,
} from "lucide-react";
import { computeAnalytics, filterTradesByRange } from "@/lib/analytics";
import { formatMoney, formatPercent, formatSignedMoney } from "@/lib/trade-math";
import type { DateRange, Trade, WorkspaceData } from "@/lib/types";
import { EquityChart, MiniSparkline, PnlBarChart, WinRateDonut } from "./charts";
import { PnlCalendar } from "./PnlCalendar";
import { Badge, btnPrimary, DirectionBadge, EmptyState, Panel, PanelHeader, PnlText, RText, Segmented } from "./ui";

export function Dashboard({
  data,
  accountId,
  range,
  onRangeChange,
  onSelectTrade,
  onSelectDay,
  onNewTrade,
  onNavigate,
}: {
  data: WorkspaceData;
  accountId: number | "all";
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  onSelectTrade: (id: number) => void;
  onSelectDay: (date: string) => void;
  onNewTrade: () => void;
  onNavigate: (tab: string) => void;
}) {
  const [chartMode, setChartMode] = useState<"equity" | "drawdown">("equity");
  const [calMonth, setCalMonth] = useState(() => new Date().toISOString().slice(0, 7));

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
  const scopedTrades = useMemo(() => filterTradesByRange(accountTrades, range), [accountTrades, range]);
  const notes = useMemo(
    () => data.dailyNotes.filter((n) => accountId === "all" || n.accountId === accountId),
    [data.dailyNotes, accountId],
  );
  const analytics = useMemo(
    () =>
      computeAnalytics({
        trades: scopedTrades,
        dailyNotes: notes,
        tags: data.tags,
        initialBalance,
        accountId,
        range,
      }),
    [scopedTrades, notes, data.tags, initialBalance, accountId, range],
  );
  const m = analytics.metrics;
  const spark = analytics.equityCurve.slice(-30).map((p) => p.equity);
  const currentEquity = analytics.equityCurve.length
    ? analytics.equityCurve[analytics.equityCurve.length - 1].equity
    : initialBalance;
  const monthlyRows = analytics.byMonth.map((r) => ({ label: r.label, value: r.pnl }));
  const recent: Trade[] = [...accountTrades]
    .sort((a, b) => +new Date(b.entryAt) - +new Date(a.entryAt))
    .slice(0, 8);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Overview</h1>
          <p className="mt-1 text-xs text-[#7c8ba6]">
            Performance across {range.key === "all" ? "all recorded trades" : "your selected window"} ·{" "}
            {formatMoney(currentEquity, currency)} current equity
          </p>
        </div>
        {onRangeChange ? <RangePicker range={range} onChange={onRangeChange} /> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Net P&L"
          value={formatSignedMoney(m.netPnl, currency)}
          positive={m.netPnl >= 0}
          icon={<Wallet size={16} />}
          sub={`${m.wins}W / ${m.losses}L · ${m.totalTrades} trades`}
          spark={spark}
          sparkPositive={m.netPnl >= 0}
        />
        <KpiCard
          label="Win rate"
          value={formatPercent(m.winRate)}
          positive={m.winRate >= 50}
          icon={<Target size={16} />}
          sub={`Payoff ${m.payoffRatio.toFixed(2)} · Avg ${m.expectancy >= 0 ? "+" : ""}${formatMoney(m.expectancy, currency)}/trade`}
        />
        <KpiCard
          label="Profit factor"
          value={m.profitFactor >= 99 ? "∞" : m.profitFactor.toFixed(2)}
          positive={m.profitFactor >= 1}
          icon={<Activity size={16} />}
          sub={`Avg R ${m.avgR >= 0 ? "+" : ""}${m.avgR.toFixed(2)}R · ${m.totalR >= 0 ? "+" : ""}${m.totalR.toFixed(1)}R total`}
        />
        <KpiCard
          label="Max drawdown"
          value={`-${formatMoney(m.maxDrawdown, currency)}`}
          positive={false}
          icon={<ArrowDownRight size={16} />}
          sub={`${m.maxDrawdownPct.toFixed(2)}% peak-to-trough · ${m.currentStreak ? `${m.currentStreak.count} ${m.currentStreak.type}s in a row` : "—"}`}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Gross profit" value={formatMoney(m.grossProfit, currency)} tone="positive" />
        <MiniStat label="Gross loss" value={`-${formatMoney(m.grossLoss, currency)}`} tone="negative" />
        <MiniStat label="Avg win / loss" value={`${formatMoney(m.avgWin, currency, true)} / ${formatMoney(m.avgLoss, currency, true)}`} />
        <MiniStat label="Commissions + swap" value={formatMoney(m.totalCommission + m.totalSwap, currency)} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader
            title={chartMode === "equity" ? "Equity curve" : "Drawdown"}
            subtitle={chartMode === "equity" ? "Cumulative closed-trade balance over time" : "Decline from running equity peak"}
            action={
              <Segmented
                value={chartMode}
                onChange={setChartMode}
                options={[{ value: "equity", label: "Equity" }, { value: "drawdown", label: "Drawdown" }]}
              />
            }
            icon={chartMode === "equity" ? <TrendingUp size={16} /> : <ArrowDownRight size={16} />}
          />
          <EquityChart points={analytics.equityCurve} currency={currency} mode={chartMode} />
        </Panel>
        <Panel>
          <PanelHeader title="Win / loss balance" subtitle="Distribution of closed outcomes" icon={<Target size={16} />} />
          <div className="flex flex-col items-center gap-4">
            <WinRateDonut wins={m.wins} losses={m.losses} breakeven={m.breakeven} />
            <div className="grid w-full grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] py-2">
                <div className="tabular text-sm font-bold text-emerald-400">{m.wins}</div>
                <div className="text-[10px] uppercase text-[#64748b]">Wins</div>
              </div>
              <div className="rounded-lg border border-rose-500/20 bg-rose-500/[0.06] py-2">
                <div className="tabular text-sm font-bold text-rose-400">{m.losses}</div>
                <div className="text-[10px] uppercase text-[#64748b]">Losses</div>
              </div>
              <div className="rounded-lg border border-[#24334b] bg-[#141e30] py-2">
                <div className="tabular text-sm font-bold text-[#94a3b8]">{m.breakeven}</div>
                <div className="text-[10px] uppercase text-[#64748b]">Flat</div>
              </div>
            </div>
            <div className="w-full space-y-1.5 border-t border-[#1e2a3f] pt-3 text-xs">
              <div className="flex justify-between"><span className="text-[#7c8ba6]">Best day</span>{m.bestDay ? <PnlText value={m.bestDay.pnl} currency={currency} /> : <span>—</span>}</div>
              <div className="flex justify-between"><span className="text-[#7c8ba6]">Worst day</span>{m.worstDay ? <PnlText value={m.worstDay.pnl} currency={currency} /> : <span>—</span>}</div>
              <div className="flex justify-between"><span className="text-[#7c8ba6]">Avg hold time</span><span className="tabular text-[#cbd5e8]">{Math.round(m.avgDurationMinutes)}m</span></div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel>
          <PanelHeader
            title="Monthly P&L"
            subtitle="Closed profit by calendar month"
            action={<button type="button" className="text-[11px] font-medium text-sky-400 hover:text-sky-300" onClick={() => onNavigate("analytics")}>Reports →</button>}
            icon={<BarChart3 size={16} />}
          />
          <PnlBarChart rows={monthlyRows} currency={currency} height={210} />
        </Panel>
        <Panel>
          <PanelHeader title="P&L calendar" subtitle="Click a day to open your daily journal" icon={<CalendarDays size={16} />} />
          <PnlCalendar
            month={calMonth}
            onMonthChange={setCalMonth}
            days={analytics.dailyPnl}
            onSelectDay={onSelectDay}
            currency={currency}
            compact
          />
        </Panel>
        <Panel>
          <PanelHeader title="Journal insights" subtitle="Patterns surfaced from your tagged trades" icon={<Sparkles size={16} />} />
          {analytics.insights.length ? (
            <div className="space-y-2.5">
              {analytics.insights.slice(0, 3).map((insight) => (
                <div
                  key={insight.id}
                  className={`rounded-lg border px-3 py-2.5 ${
                    insight.tone === "positive"
                      ? "border-emerald-500/20 bg-emerald-500/[0.05]"
                      : insight.tone === "negative"
                        ? "border-rose-500/20 bg-rose-500/[0.05]"
                        : "border-sky-500/20 bg-sky-500/[0.05]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e8eef8]">
                    <Lightbulb size={13} className={insight.tone === "negative" ? "text-rose-400" : insight.tone === "positive" ? "text-emerald-400" : "text-sky-400"} />
                    {insight.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8fa0bc]">{insight.body}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<Lightbulb size={20} />} title="More data unlocks insights" description="Log at least 5 tagged trades and we'll surface patterns in your edge and mistakes." />
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2" padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
            <PanelHeader title="Recent trades" subtitle="Click any row to open the trade journal" icon={<Flame size={16} />} />
            <div className="mb-4 flex items-center gap-2">
              <button type="button" className="text-[11px] font-medium text-sky-400 hover:text-sky-300" onClick={() => onNavigate("journal")}>View all →</button>
              <button type="button" className={btnPrimary} onClick={onNewTrade}><Plus size={14} /> Log trade</button>
            </div>
          </div>
          {recent.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-y border-[#1e2a3f] bg-[#0c1321] text-[10px] uppercase tracking-wider text-[#64748b]">
                    <th className="px-5 py-2.5 font-medium">Date</th>
                    <th className="px-3 py-2.5 font-medium">Symbol</th>
                    <th className="px-3 py-2.5 font-medium">Side</th>
                    <th className="px-3 py-2.5 text-right font-medium">Entry → Exit</th>
                    <th className="px-3 py-2.5 text-right font-medium">P&L</th>
                    <th className="px-5 py-2.5 text-right font-medium">R</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182336]">
                  {recent.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => onSelectTrade(t.id)}
                      className="cursor-pointer transition hover:bg-[#162238]"
                    >
                      <td className="tabular whitespace-nowrap px-5 py-2.5 text-[#94a3b8]">
                        {new Date(t.entryAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#e8eef8]">{t.symbol}</td>
                      <td className="px-3 py-2.5"><DirectionBadge direction={t.direction} /></td>
                      <td className="tabular whitespace-nowrap px-3 py-2.5 text-right text-[#94a3b8]">
                        {t.entryPrice} → {t.exitPrice}
                      </td>
                      <td className="px-3 py-2.5 text-right"><PnlText value={t.pnl} currency={currency} /></td>
                      <td className="px-5 py-2.5 text-right"><RText value={t.rMultiple} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<Activity size={20} />} title="No trades yet" description="Log your first trade to start building your performance history." action={<button className={btnPrimary} onClick={onNewTrade}>Log trade</button>} />
          )}
        </Panel>
        <Panel>
          <PanelHeader title="Top instruments" subtitle="Ranked by net P&L" icon={<ArrowUpRight size={16} />} />
          <div className="space-y-2.5">
            {analytics.bySymbol.slice(0, 6).map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-lg border border-[#1c2940] bg-[#0c1321] px-3 py-2 text-xs">
                <div>
                  <div className="font-semibold text-[#e8eef8]">{row.label}</div>
                  <div className="text-[10px] text-[#64748b]">{row.trades} trades · {row.winRate.toFixed(0)}% WR</div>
                </div>
                <PnlText value={row.pnl} currency={currency} />
              </div>
            ))}
            {!analytics.bySymbol.length ? <p className="py-8 text-center text-xs text-[#5c6b86]">No instrument data</p> : null}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function RangePicker({ range, onChange }: { range: DateRange; onChange: (r: DateRange) => void }) {
  const options: { key: DateRange["key"]; label: string }[] = [
    { key: "all", label: "All" },
    { key: "7d", label: "7D" },
    { key: "30d", label: "30D" },
    { key: "90d", label: "90D" },
    { key: "ytd", label: "YTD" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented
        value={options.some((o) => o.key === range.key) ? range.key : "all"}
        onChange={(key) => {
          const to = new Date().toISOString().slice(0, 10);
          let from: string | null = null;
          if (key === "7d") from = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
          else if (key === "30d") from = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
          else if (key === "90d") from = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
          else if (key === "ytd") from = `${new Date().getUTCFullYear()}-01-01`;
          onChange({ key, from, to });
        }}
        options={options.map((o) => ({ value: o.key, label: o.label }))}
      />
      <input
        type="date"
        value={range.from ?? ""}
        onChange={(e) => onChange({ ...range, key: "custom", from: e.target.value || null })}
        className="rounded-lg border border-[#24334b] bg-[#0b1220] px-2 py-1 text-[11px] text-[#94a3b8] outline-none focus:border-sky-400/70"
        title="From date"
      />
      <span className="text-[11px] text-[#5c6b86]">→</span>
      <input
        type="date"
        value={range.to ?? ""}
        onChange={(e) => onChange({ ...range, key: "custom", to: e.target.value || null })}
        className="rounded-lg border border-[#24334b] bg-[#0b1220] px-2 py-1 text-[11px] text-[#94a3b8] outline-none focus:border-sky-400/70"
        title="To date"
      />
    </div>
  );
}

function KpiCard({
  label,
  value,
  positive,
  icon,
  sub,
  spark,
  sparkPositive,
}: {
  label: string;
  value: string;
  positive: boolean;
  icon: React.ReactNode;
  sub: string;
  spark?: number[];
  sparkPositive?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#1e2a3f] bg-[#101827] p-4 shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
      <div className={`absolute inset-x-0 top-0 h-[2px] ${positive ? "bg-gradient-to-r from-emerald-500/80 to-cyan-400/60" : "bg-gradient-to-r from-rose-500/80 to-orange-400/60"}`} />
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#7c8ba6]">{label}</span>
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${positive ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
          {icon}
        </span>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className={`tabular text-2xl font-bold tracking-tight ${positive ? "text-[#f2f7ff]" : "text-rose-300"}`}>
          {value}
        </div>
        {spark ? <MiniSparkline values={spark} positive={sparkPositive ?? positive} /> : null}
      </div>
      <p className="mt-1.5 truncate text-[11px] text-[#64748b]">{sub}</p>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: "positive" | "negative" }) {
  return (
    <div className="rounded-lg border border-[#1c2940] bg-[#0d1422] px-3.5 py-2.5">
      <div className="text-[10px] uppercase tracking-wider text-[#64748b]">{label}</div>
      <div className={`tabular mt-0.5 text-sm font-semibold ${tone === "positive" ? "text-emerald-400" : tone === "negative" ? "text-rose-400" : "text-[#dbe4f3]"}`}>
        {value}
      </div>
    </div>
  );
}
