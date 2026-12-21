"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, PenLine, TrendingUp } from "lucide-react";
import { computeDailyPnl } from "@/lib/analytics";
import { dateKey, formatSignedMoney } from "@/lib/trade-math";
import type { WorkspaceData } from "@/lib/types";
import { PnlCalendar } from "./PnlCalendar";
import { btnGhost, Panel, PanelHeader, PnlText, RText } from "./ui";

export function CalendarPage({
  data,
  accountId,
  onSelectDay,
  onSelectTrade,
}: {
  data: WorkspaceData;
  accountId: number | "all";
  onSelectDay: (date: string) => void;
  onSelectTrade: (id: number) => void;
}) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string>(() => dateKey(new Date()));
  const currency =
    accountId === "all" ? "USD" : data.accounts.find((a) => a.id === accountId)?.currency ?? "USD";
  const scopedTrades = useMemo(
    () => data.trades.filter((t) => accountId === "all" || t.accountId === accountId),
    [data.trades, accountId],
  );
  const days = useMemo(
    () => computeDailyPnl(scopedTrades, data.dailyNotes, accountId),
    [scopedTrades, data.dailyNotes, accountId],
  );
  const monthDays = days.filter((d) => d.date.startsWith(month));
  const monthPnl = monthDays.reduce((s, d) => s + d.pnl, 0);
  const activeDays = monthDays.filter((d) => d.trades > 0);
  const winningDays = activeDays.filter((d) => d.pnl > 0).length;
  const losingDays = activeDays.filter((d) => d.pnl < 0).length;
  const bestDay = monthDays.length ? monthDays.reduce((a, b) => (b.pnl > a.pnl ? b : a)) : null;
  const noteCount = monthDays.filter((d) => d.hasNote).length;
  const dayData = days.find((d) => d.date === selectedDay);
  const dayTrades = scopedTrades
    .filter((t) => dateKey(t.exitAt) === selectedDay)
    .sort((a, b) => +new Date(a.entryAt) - +new Date(b.entryAt));
  const dayNote = data.dailyNotes.find(
    (n) => n.noteDate === selectedDay && (accountId === "all" || n.accountId === accountId),
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">P&L Calendar</h1>
        <p className="mt-1 text-xs text-[#7c8ba6]">
          See your profit and loss day by day, spot streaks, and jump straight into daily reflections.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <SummaryTile label="Month P&L" value={<PnlText value={monthPnl} currency={currency} />} />
        <SummaryTile label="Trading days" value={`${activeDays.length}`} sub={`${winningDays} green · ${losingDays} red`} />
        <SummaryTile label="Winning days" value={`${activeDays.length ? ((winningDays / activeDays.length) * 100).toFixed(0) : "0"}%`} />
        <SummaryTile label="Best day" value={bestDay && bestDay.pnl > 0 ? <PnlText value={bestDay.pnl} currency={currency} /> : "—"} sub={bestDay?.date.slice(5)} />
        <SummaryTile label="Journal entries" value={`${noteCount}`} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader
            title="Monthly heatmap"
            subtitle="Color intensity reflects daily net P&L · pencil marks days with a journal entry"
            icon={<CalendarDays size={16} />}
          />
          <PnlCalendar
            month={month}
            onMonthChange={(m) => { setMonth(m); setSelectedDay(`${m}-01`); }}
            days={days}
            onSelectDay={setSelectedDay}
            currency={currency}
          />
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#1e2a3f] pt-4 text-center text-xs">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Week P&L</div>
              <div className="mt-1">
                <PnlText value={monthDays.filter((d) => d.date >= getWeekStart(selectedDay) && d.date <= getWeekEnd(selectedDay)).reduce((s, d) => s + d.pnl, 0)} currency={currency} />
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Total month volume</div>
              <div className="tabular mt-1 font-semibold text-[#e8eef8]">{monthDays.reduce((s, d) => s + d.trades, 0)} trades</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Avg per trading day</div>
              <div className="mt-1">
                <PnlText value={activeDays.length ? monthPnl / activeDays.length : 0} currency={currency} />
              </div>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title={selectedDay}
            subtitle={dayData ? `${dayData.trades} trades · ${formatSignedMoney(dayData.pnl, currency)}` : "No trading activity"}
            action={
              <button type="button" className="flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300" onClick={() => onSelectDay(selectedDay)}>
                Daily journal <ArrowRight size={12} />
              </button>
            }
            icon={<TrendingUp size={16} />}
          />
          {dayTrades.length ? (
            <div className="space-y-2">
              {dayTrades.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTrade(t.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-[#1c2940] bg-[#0c1321] px-3 py-2 text-left text-xs transition hover:border-[#365077]"
                >
                  <div>
                    <div className="font-semibold text-white">{t.symbol} <span className="text-[10px] uppercase text-[#7c8ba6]">{t.direction}</span></div>
                    <div className="tabular text-[10px] text-[#64748b]">{t.entryPrice} → {t.exitPrice}</div>
                  </div>
                  <div className="text-right">
                    <PnlText value={t.pnl} currency={currency} className="block" />
                    <RText value={t.rMultiple} className="text-[10px]" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-[#5c6b86]">No closed trades on this day.</p>
          )}

          {dayNote ? (
            <div className="mt-4 rounded-lg border border-sky-500/20 bg-sky-500/[0.05] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                <PenLine size={12} /> Daily note · {dayNote.mood}
              </div>
              <p className="line-clamp-4 whitespace-pre-line text-[11px] leading-relaxed text-[#9fb0cb]">
                {dayNote.content || "Empty note"}
              </p>
              <button type="button" className={btnGhost + " mt-3 w-full py-1.5 text-[11px]"} onClick={() => onSelectDay(selectedDay)}>
                Open journal entry
              </button>
            </div>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}

function SummaryTile({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#1e2a3f] bg-[#101827] px-4 py-3">
      <div className="text-[10px] uppercase tracking-wider text-[#64748b]">{label}</div>
      <div className="tabular mt-1 text-lg font-bold text-[#e8eef8]">{value}</div>
      {sub ? <div className="mt-0.5 text-[10px] text-[#64748b]">{sub}</div> : null}
    </div>
  );
}

function getWeekStart(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return dateKey(d);
}
function getWeekEnd(date: string): string {
  const d = new Date(`${getWeekStart(date)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 6);
  return dateKey(d);
}
