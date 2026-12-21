"use client";

import { useState } from "react";
import type { BreakdownRow, EquityPoint } from "@/lib/types";
import { formatMoney, formatSignedMoney } from "@/lib/trade-math";

const W = 800;
const H = 250;
const PAD = { top: 18, right: 16, bottom: 28, left: 58 };

export function EquityChart({
  points,
  currency = "USD",
  mode = "equity",
}: {
  points: EquityPoint[];
  currency?: string;
  mode?: "equity" | "drawdown";
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!points.length) return null;

  const values = points.map((p) => (mode === "equity" ? p.equity : -p.drawdown));
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = Math.max(1, rawMax - rawMin);
  const min = mode === "equity" ? rawMin - span * 0.12 : Math.min(-1, rawMin * 1.15);
  const max = mode === "equity" ? rawMax + span * 0.12 : 0;
  const range = Math.max(1, max - min);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + (1 - (v - min) / range) * plotH;

  const line = points
    .map((_, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(values[i]).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${(PAD.top + plotH).toFixed(1)} L${x(0).toFixed(1)},${(PAD.top + plotH).toFixed(1)} Z`;

  const ticks = Array.from({ length: 5 }, (_, i) => min + (range * i) / 4);
  const color = mode === "equity" ? (values[values.length - 1] >= values[0] ? "#22d3ee" : "#fb7185") : "#f43f5e";
  const gradientId = mode === "equity" ? "equityFill" : "drawdownFill";
  const active = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full select-none"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * W;
          const idx = Math.round(((relX - PAD.left) / plotW) * (points.length - 1));
          setHoverIdx(Math.max(0, Math.min(points.length - 1, idx)));
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="#1c2940"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
            <text x={PAD.left - 8} y={y(t) + 3.5} textAnchor="end" fill="#64748b" fontSize="10">
              {mode === "equity"
                ? formatMoney(t, currency, true)
                : `-${Math.abs(t).toFixed(0)}`}
            </text>
          </g>
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        {[0, Math.floor((points.length - 1) / 3), Math.floor(((points.length - 1) * 2) / 3), points.length - 1]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((i) => (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fill="#64748b" fontSize="10">
              {points[i].date.slice(5)}
            </text>
          ))}
        {hoverIdx !== null && active ? (
          <g>
            <line
              x1={x(hoverIdx)}
              x2={x(hoverIdx)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke="#64748b"
              strokeDasharray="3 3"
            />
            <circle cx={x(hoverIdx)} cy={y(values[hoverIdx])} r="4.5" fill={color} stroke="#0b1220" strokeWidth="2" />
          </g>
        ) : null}
      </svg>
      {hoverIdx !== null && active ? (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-lg border border-[#2b3a55] bg-[#0b1220]/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur"
          style={{
            left: `clamp(4px, ${(x(hoverIdx) / W) * 100}%, calc(100% - 170px))`,
          }}
        >
          <div className="font-medium text-[#94a3b8]">{active.date}</div>
          {mode === "equity" ? (
            <>
              <div className="tabular mt-0.5 font-semibold text-[#e8eef8]">
                {formatMoney(active.equity, currency)} equity
              </div>
              <div className="tabular text-[#7c8ba6]">
                DD {formatMoney(active.drawdown, currency)} ({active.drawdownPct.toFixed(1)}%)
              </div>
            </>
          ) : (
            <div className="tabular mt-0.5 font-semibold text-rose-400">
              -{formatMoney(active.drawdown, currency)} ({active.drawdownPct.toFixed(2)}%)
            </div>
          )}
          {active.tradeCount > 0 ? (
            <div className="text-[#64748b]">{active.tradeCount} trade{active.tradeCount > 1 ? "s" : ""}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function PnlBarChart({
  rows,
  currency = "USD",
  height = 200,
}: {
  rows: { label: string; value: number }[];
  currency?: string;
  height?: number;
}) {
  if (!rows.length) {
    return <div className="flex h-40 items-center justify-center text-xs text-[#5c6b86]">No data in this period</div>;
  }
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  const zeroY = height / 2;
  const usable = height / 2 - 22;
  const gap = rows.length > 20 ? 2 : 6;
  const barW = Math.max(3, Math.min(44, 720 / rows.length - gap));

  return (
    <svg viewBox={`0 0 800 ${height}`} className="w-full select-none">
      <line x1="30" x2="790" y1={zeroY} y2={zeroY} stroke="#2b3a55" strokeWidth="1" />
      {rows.map((r, i) => {
        const x = 36 + i * ((754 - barW) / rows.length) + (754 / rows.length - barW) / 2;
        const h = Math.max(r.value === 0 ? 1 : 2, (Math.abs(r.value) / maxAbs) * usable);
        const y = r.value >= 0 ? zeroY - h : zeroY;
        const fill = r.value > 0 ? "#10b981" : r.value < 0 ? "#f43f5e" : "#334155";
        const showLabel = rows.length <= 14 || i % Math.ceil(rows.length / 10) === 0;
        return (
          <g key={`${r.label}-${i}`}>
            <rect x={x} y={y} width={barW} height={h} rx={Math.min(3, barW / 3)} fill={fill} opacity="0.88">
              <title>{`${r.label}: ${formatSignedMoney(r.value, currency)}`}</title>
            </rect>
            {showLabel ? (
              <text x={x + barW / 2} y={height - 6} textAnchor="middle" fill="#64748b" fontSize="10">
                {r.label.length > 8 ? r.label.slice(5) : r.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export function HorizontalBreakdown({
  rows,
  currency = "USD",
  maxRows = 8,
  emptyText = "No trades to break down yet",
}: {
  rows: BreakdownRow[];
  currency?: string;
  maxRows?: number;
  emptyText?: string;
}) {
  const shown = rows.slice(0, maxRows);
  if (!shown.length) {
    return <p className="py-6 text-center text-xs text-[#5c6b86]">{emptyText}</p>;
  }
  const maxAbs = Math.max(1, ...shown.map((r) => Math.abs(r.pnl)));
  return (
    <div className="space-y-3">
      {shown.map((r) => {
        const pct = (Math.abs(r.pnl) / maxAbs) * 100;
        const positive = r.pnl >= 0;
        return (
          <div key={r.label}>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: r.color ?? (positive ? "#10b981" : "#f43f5e") }}
                />
                <span className="truncate font-medium text-[#dbe4f3]">{r.label}</span>
                <span className="shrink-0 text-[10px] text-[#64748b]">{r.trades}t · {r.winRate.toFixed(0)}% WR</span>
              </div>
              <span className={`tabular shrink-0 font-semibold ${positive ? "text-emerald-400" : "text-rose-400"}`}>
                {formatSignedMoney(r.pnl, currency)}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#182336]">
              <div
                className={`h-full rounded-full ${positive ? "bg-gradient-to-r from-emerald-500/70 to-emerald-400" : "bg-gradient-to-r from-rose-500/70 to-rose-400"}`}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RDistribution({ buckets }: { buckets: { label: string; count: number }[] }) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <div className="flex h-40 items-end gap-2 pt-4">
      {buckets.map((b, i) => {
        const h = (b.count / max) * 100;
        const positive = i >= 3;
        return (
          <div key={b.label} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="tabular text-[10px] text-[#8796b0]">{b.count || ""}</span>
            <div className="flex h-28 w-full items-end">
              <div
                className={`w-full rounded-t-md transition-all ${positive ? "bg-emerald-500/75" : "bg-rose-500/75"}`}
                style={{ height: `${Math.max(b.count ? 6 : 2, h)}%` }}
                title={`${b.label}: ${b.count} trades`}
              />
            </div>
            <span className="whitespace-nowrap text-[9px] text-[#64748b]">{b.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function MiniSparkline({ values, positive }: { values: number[]; positive: boolean }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / span) * 24}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-24" preserveAspectRatio="none">
      <polyline
        points={pts}
        fill="none"
        stroke={positive ? "#10b981" : "#f43f5e"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WinRateDonut({ wins, losses, breakeven }: { wins: number; losses: number; breakeven: number }) {
  const total = wins + losses + breakeven;
  const pct = total ? (wins / total) * 100 : 0;
  const r = 42;
  const c = 2 * Math.PI * r;
  const winLen = (pct / 100) * c;
  const lossLen = total ? ((losses / total) * c) : 0;
  const beLen = total ? ((breakeven / total) * c) : 0;
  return (
    <div className="relative flex h-32 w-32 items-center justify-center">
      <svg viewBox="0 0 110 110" className="h-32 w-32 -rotate-90">
        <circle cx="55" cy="55" r={r} fill="none" stroke="#182336" strokeWidth="10" />
        <circle cx="55" cy="55" r={r} fill="none" stroke="#10b981" strokeWidth="10" strokeDasharray={`${winLen} ${c}`} />
        <circle
          cx="55"
          cy="55"
          r={r}
          fill="none"
          stroke="#f43f5e"
          strokeWidth="10"
          strokeDasharray={`${lossLen} ${c}`}
          strokeDashoffset={-winLen}
        />
        {beLen > 0 ? (
          <circle
            cx="55"
            cy="55"
            r={r}
            fill="none"
            stroke="#64748b"
            strokeWidth="10"
            strokeDasharray={`${beLen} ${c}`}
            strokeDashoffset={-(winLen + lossLen)}
          />
        ) : null}
      </svg>
      <div className="absolute text-center">
        <div className="tabular text-xl font-bold text-[#e8eef8]">{pct.toFixed(1)}%</div>
        <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Win rate</div>
      </div>
    </div>
  );
}
