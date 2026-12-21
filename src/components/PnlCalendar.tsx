"use client";

import { ChevronLeft, ChevronRight, PenLine } from "lucide-react";
import { formatSignedMoney } from "@/lib/trade-math";
import type { CalendarDay } from "@/lib/types";

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function PnlCalendar({
  month,
  onMonthChange,
  days,
  onSelectDay,
  currency = "USD",
  compact = false,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  days: CalendarDay[];
  onSelectDay: (date: string) => void;
  currency?: string;
  compact?: boolean;
}) {
  const [year, mon] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const startOffset = first.getUTCDay(); // Sunday=0
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      `${year}-${String(mon).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`,
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const byDate = new Map(days.map((d) => [d.date, d]));
  const maxAbs = Math.max(1, ...days.map((d) => Math.abs(d.pnl)));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-[#e8eef8]">{monthLabel(month)}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            className="rounded-md p-1 text-[#7c8ba6] transition hover:bg-[#1b2740] hover:text-white"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(new Date().toISOString().slice(0, 7))}
            className="rounded-md px-2 py-0.5 text-[11px] text-[#7c8ba6] hover:bg-[#1b2740] hover:text-white"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            className="rounded-md p-1 text-[#7c8ba6] transition hover:bg-[#1b2740] hover:text-white"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i} className="pb-1 text-center text-[10px] font-medium uppercase text-[#5c6b86]">
            {d}
          </div>
        ))}
        {cells.map((date, i) => {
          if (!date) return <div key={`empty-${i}`} className={compact ? "h-10" : "h-16"} />;
          const data = byDate.get(date);
          const intensity = data ? Math.min(1, Math.abs(data.pnl) / (maxAbs * 0.72)) : 0;
          const bg = data
            ? data.pnl > 0
              ? `rgba(16,185,129,${(0.12 + intensity * 0.46).toFixed(2)})`
              : data.pnl < 0
                ? `rgba(244,63,94,${(0.12 + intensity * 0.46).toFixed(2)})`
                : "rgba(30,41,59,0.7)"
            : "rgba(15,23,38,0.45)";
          const isToday = date === new Date().toISOString().slice(0, 10);
          return (
            <button
              type="button"
              key={date}
              onClick={() => onSelectDay(date)}
              title={`${date}${data ? ` · ${formatSignedMoney(data.pnl, currency)} · ${data.trades} trades` : ""}`}
              className={`relative flex flex-col justify-between rounded-md border p-1 text-left transition hover:ring-1 hover:ring-sky-400/60 ${
                compact ? "h-10" : "h-16"
              } ${isToday ? "border-sky-400/70" : "border-[#1c2940]"}`}
              style={{ backgroundColor: bg }}
            >
              <div className="flex items-start justify-between">
                <span className="tabular text-[10px] font-medium text-[#cbd5e8]">{Number(date.slice(8))}</span>
                {data?.hasNote ? <PenLine size={compact ? 9 : 11} className="text-sky-300/90" /> : null}
              </div>
              {data && !compact ? (
                <div className="tabular truncate text-[10px] font-semibold leading-none text-white/90">
                  {data.pnl !== 0 ? formatSignedMoney(data.pnl, currency).replace(/\.00$/, "") : data.trades ? "$0" : ""}
                </div>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px] text-[#64748b]">
        <span>Loss</span>
        <div className="flex items-center gap-1">
          <span className="h-2.5 w-4 rounded-sm bg-rose-500/20" />
          <span className="h-2.5 w-4 rounded-sm bg-rose-500/60" />
          <span className="h-2.5 w-4 rounded-sm bg-[#182336]" />
          <span className="h-2.5 w-4 rounded-sm bg-emerald-500/50" />
          <span className="h-2.5 w-4 rounded-sm bg-emerald-500/80" />
        </div>
        <span>Profit</span>
      </div>
    </div>
  );
}
