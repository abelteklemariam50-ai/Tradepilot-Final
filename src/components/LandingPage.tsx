"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowDownRight, ArrowRight, BarChart3, BookOpenText,
  CalendarDays, Check, ChevronDown, Download, FileSpreadsheet,
  Layers, Lightbulb, Menu, NotebookPen, ShieldCheck, Sparkles,
  Star, Tags, Target, TrendingUp, Wallet, Waves, X,
} from "lucide-react";
import { formatMoney, formatPercent, formatPrice, formatSignedMoney } from "@/lib/trade-math";
import type { BreakdownRow, CalendarDay, EquityPoint, Insight } from "@/lib/types";
import { EquityChart, HorizontalBreakdown } from "./charts";
import { PnlCalendar } from "./PnlCalendar";
import { Badge, DirectionBadge, PnlText, RText, Segmented } from "./ui";

export interface LandingSnapshot {
  initialBalance: number;
  currentEquity: number;
  netPnl: number;
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  totalTrades: number;
  wins: number;
  losses: number;
  avgR: number;
  accountCount: number;
  noteCount: number;
  tagCount: number;
  equityCurve: EquityPoint[];
  dailyPnl: CalendarDay[];
  defaultMonth: string;
  byTag: BreakdownRow[];
  bySymbol: BreakdownRow[];
  recentTrades: {
    id: number;
    symbol: string;
    direction: "long" | "short";
    entryAt: string;
    entryPrice: number;
    exitPrice: number;
    pnl: number;
    rMultiple: number | null;
    rating: number | null;
    tags: { name: string; color: string }[];
  }[];
  sampleNote: {
    noteDate: string;
    mood: string;
    mindsetRating: number;
    content: string;
    lessons: string;
  } | null;
  insights: Insight[];
}

type ShowcaseTab = "journal" | "daily" | "calendar" | "analytics";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#showcase", label: "Showcase" },
  { href: "#workflow", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

const PLATFORMS = [
  { code: "MT5", name: "MetaTrader 5", color: "#38bdf8" },
  { code: "MT4", name: "MetaTrader 4", color: "#818cf8" },
  { code: "cT", name: "cTrader", color: "#34d399" },
  { code: "TL", name: "TradeLocker", color: "#22d3ee" },
  { code: "TV", name: "Tradovate", color: "#a78bfa" },
  { code: "BY", name: "Bybit", color: "#fbbf24" },
  { code: "BN", name: "Binance", color: "#f59e0b" },
  { code: "IB", name: "Interactive Brokers", color: "#fb7185" },
  { code: "CSV", name: "CSV Import", color: "#94a3b8" },
];

const FEATURES = [
  {
    icon: BookOpenText,
    title: "Context-rich trade log",
    body: "Capture entry, exit, stop, size, commissions, tags, ratings, and chart screenshots next to every closed trade.",
    color: "#38bdf8",
  },
  {
    icon: NotebookPen,
    title: "Daily session journal",
    body: "Document your pre-market plan, dominant mood, discipline rating, and post-session lessons with auto-save.",
    color: "#a78bfa",
  },
  {
    icon: CalendarDays,
    title: "Interactive P&L calendar",
    body: "Spot hot streaks and red days at a glance with color-coded daily net P&L and pencil markers for journaled days.",
    color: "#10b981",
  },
  {
    icon: Tags,
    title: "Strategy & mistake tags",
    body: "Label setups, execution habits, mistakes, and psychology so TradePilot shows what builds—or drains—your equity.",
    color: "#f472b6",
  },
  {
    icon: Wallet,
    title: "Multi-account portfolios",
    body: "Switch effortlessly between personal FX accounts, prop challenges, or combined portfolio metrics in one click.",
    color: "#fbbf24",
  },
  {
    icon: FileSpreadsheet,
    title: "Fast CSV import & export",
    body: "Bring broker history in cleanly from CSV exports and take your full annotated journal with you anytime.",
    color: "#2dd4bf",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Bring your trades in",
    body: "Log executions manually with live P&L and R-multiple math, or bulk-import broker statements via CSV in seconds.",
  },
  {
    num: "02",
    title: "Tag setups & reflect daily",
    body: "Review trades with keyboard arrows, attach chart screenshots, and write auto-saved daily reflections using reusable templates.",
  },
  {
    num: "03",
    title: "Double down on your edge",
    body: "Slice performance by setup, mistake, symbol, session, and direction so every rule change is backed by your own data.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "The P&L calendar and expandable trade drawer completely changed how I review my London session. I finally cut out my early-entry losses.",
    name: "Daniel Brooks",
    role: "FX & Gold Trader",
  },
  {
    quote:
      "Everything stays focused on execution quality. Tagging mistakes and seeing the exact dollar cost makes discipline way easier to stick to.",
    name: "Hannah Reyes",
    role: "Funded Prop Trader",
  },
  {
    quote:
      "Clean dark workspace, zero clutter, auto-saving notes, and real R-multiple analytics out of the box. Best journal flow I've used.",
    name: "Samir Patel",
    role: "Index & Crypto Trader",
  },
];

const FAQS = [
  {
    q: "Is the TradePilot trading journal free to use?",
    a: "Yes. The core TradePilot journal—including unlimited manual trades, CSV import/export, daily notes, screenshots, tags, P&L calendar, and core analytics—is free forever with no credit card required.",
  },
  {
    q: "Can I add trades without connecting a live broker?",
    a: "Absolutely. Import trade histories from any CSV file or enter trades manually with automatic P&L and R-multiple calculations across FX pairs, gold, indices, and crypto.",
  },
  {
    q: "How do multiple accounts and prop challenges work?",
    a: "Create as many accounts as you need with separate brokers, currencies, and starting balances. Switch the top-left account dropdown to inspect one account or view your combined portfolio.",
  },
  {
    q: "Are R-multiples and drawdown calculated automatically?",
    a: "Yes. Whenever a trade includes a stop loss, TradePilot computes your exact risk-adjusted R-multiple, equity curve, running peak-to-trough drawdown, expectancy, and profit factor.",
  },
  {
    q: "Can I install TradePilot as a desktop app on my taskbar?",
    a: "Yes. TradePilot includes a standalone Web App Manifest and icons. Once hosted at an HTTPS URL (or run locally on localhost), open it in Microsoft Edge or Google Chrome, choose Apps → Install TradePilot, and right-click the taskbar icon to pin it.",
  },
  {
    q: "Does TradePilot provide trading signals or financial advice?",
    a: "No. TradePilot is strictly a journaling, review, and performance analytics workspace built to help you evaluate your own decisions and trading process.",
  },
];

export function LandingPage({ snapshot }: { snapshot: LandingSnapshot }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [heroChartMode, setHeroChartMode] = useState<"equity" | "drawdown">("equity");
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>("calendar");
  const [analyticsSplit, setAnalyticsSplit] = useState<"tags" | "symbols">("tags");
  const [calMonth, setCalMonth] = useState(snapshot.defaultMonth);
  const [selectedCalDay, setSelectedCalDay] = useState<string | null>(
    snapshot.dailyPnl[snapshot.dailyPnl.length - 1]?.date ?? null,
  );
  const [yearly, setYearly] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeDay = selectedCalDay
    ? snapshot.dailyPnl.find((d) => d.date === selectedCalDay) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#070b14] text-[#e8eef8]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#1a2538]/80 bg-[#070b14]/82 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 text-[#04101d] shadow-[0_6px_20px_rgba(56,189,248,0.28)]">
              <Waves size={20} strokeWidth={2.4} />
            </div>
            <span className="text-[15px] font-bold tracking-tight text-white">TradePilot</span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#8fa0bc] transition hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              href="/app"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#cbd5e8] transition hover:bg-[#141e30] hover:text-white"
            >
              Open Journal
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-[#04101d] shadow-[0_6px_24px_rgba(56,189,248,0.25)] transition hover:brightness-110 active:scale-[0.98]"
            >
              Start Free <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#24334b] bg-[#101827] text-[#cbd5e8] md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {mobileMenu ? (
          <div className="border-t border-[#1a2538] bg-[#0b111d] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenu(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#cbd5e8] hover:bg-[#141e30] hover:text-white"
                >
                  {link.label}
                </a>
              ))}
              <Link
                href="/app"
                onClick={() => setMobileMenu(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#04101d]"
              >
                Launch TradePilot <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pb-16 pt-14 sm:pb-24 sm:pt-20">
        <div className="hero-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-sky-500/10 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/[0.08] px-3.5 py-1.5 text-xs font-medium text-sky-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
              Trading journal, P&L calendar &amp; performance analytics
            </div>

            <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-white sm:text-6xl sm:leading-[1.06]">
              Your trading.{" "}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                Clearer every session.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-[#94a3b8] sm:text-lg">
              Bring every trade, chart screenshot, and daily reflection into one focused workspace. Track your equity curve, spot costly habits, and refine the setups that actually pay.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-6 py-3 text-sm font-semibold text-[#04101d] shadow-[0_12px_36px_rgba(56,189,248,0.28)] transition hover:brightness-110 active:scale-[0.98]"
              >
                Launch TradePilot <ArrowRight size={16} />
              </Link>
              <a
                href="#showcase"
                className="inline-flex items-center gap-2 rounded-xl border border-[#26354e] bg-[#101827]/90 px-6 py-3 text-sm font-medium text-[#dbe4f3] transition hover:border-[#3b5278] hover:bg-[#162238]"
              >
                Explore the workspace
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#64748b]">
              <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-emerald-400" /> Free core journal</span>
              <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-emerald-400" /> No credit card needed</span>
              <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-emerald-400" /> Multi-account &amp; CSV ready</span>
            </div>
          </div>

          {/* Live App Preview Window */}
          <div className="relative mx-auto mt-14 max-w-6xl">
            <div className="overflow-hidden rounded-2xl border border-[#263651] bg-[#0b111d] shadow-[0_32px_100px_rgba(0,0,0,0.65)]">
              {/* Browser Chrome */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1a2538] bg-[#0d1422] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#334155]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#334155]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#334155]" />
                  <span className="ml-3 rounded-md border border-[#1e2a3f] bg-[#070b14] px-3 py-1 text-[11px] text-[#7c8ba6]">
                    tradepilot / app · Live Workspace Preview
                  </span>
                </div>
                <Link
                  href="/app"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 transition hover:text-sky-300"
                >
                  Open full app <ArrowRight size={13} />
                </Link>
              </div>

              <div className="p-4 sm:p-6">
                {/* Preview KPI row */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <HeroKpi
                    label="Net P&L"
                    value={formatSignedMoney(snapshot.netPnl)}
                    sub={`${snapshot.wins}W / ${snapshot.losses}L · ${snapshot.totalTrades} trades`}
                    positive={snapshot.netPnl >= 0}
                  />
                  <HeroKpi
                    label="Win rate"
                    value={formatPercent(snapshot.winRate)}
                    sub={`Avg ${snapshot.avgR >= 0 ? "+" : ""}${snapshot.avgR.toFixed(2)}R per trade`}
                    positive={snapshot.winRate >= 50}
                  />
                  <HeroKpi
                    label="Profit factor"
                    value={snapshot.profitFactor >= 99 ? "∞" : snapshot.profitFactor.toFixed(2)}
                    sub={`${snapshot.accountCount} connected accounts`}
                    positive={snapshot.profitFactor >= 1}
                  />
                  <HeroKpi
                    label="Max drawdown"
                    value={`-${formatMoney(snapshot.maxDrawdown)}`}
                    sub={`${snapshot.maxDrawdownPct.toFixed(2)}% peak-to-trough`}
                    positive={false}
                  />
                </div>

                {/* Preview chart + recent trades */}
                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="rounded-xl border border-[#1e2a3f] bg-[#101827] p-4 lg:col-span-2">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          {heroChartMode === "equity" ? (
                            <TrendingUp size={15} className="text-sky-400" />
                          ) : (
                            <ArrowDownRight size={15} className="text-rose-400" />
                          )}
                          {heroChartMode === "equity" ? "Equity curve" : "Drawdown profile"}
                        </div>
                        <p className="text-[11px] text-[#64748b]">
                          {formatMoney(snapshot.currentEquity)} current balance · hover to inspect
                        </p>
                      </div>
                      <Segmented
                        size="xs"
                        value={heroChartMode}
                        onChange={setHeroChartMode}
                        options={[
                          { value: "equity", label: "Equity" },
                          { value: "drawdown", label: "Drawdown" },
                        ]}
                      />
                    </div>
                    <EquityChart points={snapshot.equityCurve} mode={heroChartMode} />
                  </div>

                  <div className="flex flex-col rounded-xl border border-[#1e2a3f] bg-[#101827] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">Recent trades</span>
                      <Link href="/app?tab=journal" className="text-[11px] text-sky-400 hover:text-sky-300">
                        View log →
                      </Link>
                    </div>
                    <div className="flex-1 space-y-2">
                      {snapshot.recentTrades.slice(0, 5).map((t) => (
                        <Link
                          key={t.id}
                          href="/app?tab=journal"
                          className="flex items-center justify-between rounded-lg border border-[#1c2940] bg-[#0c1321] px-3 py-2 text-xs transition hover:border-[#365077]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">{t.symbol}</span>
                            <DirectionBadge direction={t.direction} />
                          </div>
                          <div className="text-right">
                            <PnlText value={t.pnl} className="block" />
                            <RText value={t.rMultiple} className="text-[10px]" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platforms Band */}
      <section className="border-y border-[#1a2538] bg-[#0a101b] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-medium uppercase tracking-[0.16em] text-[#64748b]">
            Built for workflows across leading trading platforms &amp; CSV exports
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {PLATFORMS.map((p) => (
              <div
                key={p.name}
                className="inline-flex items-center gap-2 rounded-lg border border-[#1e2a3f] bg-[#101827] px-3.5 py-2 text-xs font-medium text-[#cbd5e8]"
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-md text-[9px] font-bold"
                  style={{ backgroundColor: `${p.color}20`, color: p.color }}
                >
                  {p.code}
                </span>
                {p.name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Product Showcase */}
      <section id="showcase" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">
                Your workspace
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Every tool you need to review like a pro.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#8fa0bc] sm:text-base">
                Move seamlessly from a single trade screenshot to your monthly calendar and edge analytics—without jumping across spreadsheets.
              </p>
            </div>
            <Segmented<ShowcaseTab>
              value={showcaseTab}
              onChange={setShowcaseTab}
              options={[
                { value: "calendar", label: "P&L Calendar" },
                { value: "journal", label: "Trade Journal" },
                { value: "daily", label: "Daily Notes" },
                { value: "analytics", label: "Analytics" },
              ]}
            />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left narrative panel */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#1e2a3f] bg-[#101827] p-6 lg:col-span-4">
              {showcaseTab === "calendar" ? (
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400">
                    <CalendarDays size={20} />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-white">P&amp;L Calendar</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8fa0bc]">
                    Instant visual feedback on daily, weekly, and monthly consistency. Every journaled day displays a pencil icon so you can jump straight back to your mindset notes.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-xs text-[#cbd5e8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Color-scaled profit &amp; loss intensity</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Click any date to inspect trades</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Spot streaks &amp; overtrading days</li>
                  </ul>
                  {activeDay ? (
                    <div className="mt-6 rounded-xl border border-[#24334b] bg-[#0b1220] p-3.5 text-xs">
                      <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Selected day · {activeDay.date}</div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[#cbd5e8]">{activeDay.trades} trade{activeDay.trades !== 1 ? "s" : ""}</span>
                        <PnlText value={activeDay.pnl} />
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {showcaseTab === "journal" ? (
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-400">
                    <BookOpenText size={20} />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-white">Trade Journal</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8fa0bc]">
                    Filter by symbol, direction, outcome, tag, or date range. Open any row to edit notes, toggle tags, attach chart screenshots, and flip through executions with arrow keys.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-xs text-[#cbd5e8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Automatic P&amp;L &amp; R-multiple math</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Inline note auto-save &amp; star ratings</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Setup comparison right in the drawer</li>
                  </ul>
                </div>
              ) : null}

              {showcaseTab === "daily" ? (
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-400">
                    <NotebookPen size={20} />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-white">Daily Journal</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8fa0bc]">
                    Keep your pre-market game plan, emotional check-in, and end-of-day lessons alongside that day&apos;s actual P&amp;L—including no-trade days.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-xs text-[#cbd5e8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Reusable pre- &amp; post-session templates</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Mood pills &amp; 1–5 discipline score</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Daily chart screenshot attachments</li>
                  </ul>
                </div>
              ) : null}

              {showcaseTab === "analytics" ? (
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/12 text-cyan-400">
                    <BarChart3 size={20} />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-white">Analytics &amp; Insights</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8fa0bc]">
                    Go beyond closing balance. Understand expectancy, payoff ratio, R distribution, session edge, and rule-based TradePilot insights surfaced from your tags.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-xs text-[#cbd5e8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Breakdown by setup, mistake &amp; symbol</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> UTC session &amp; long/short asymmetry</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Automated pattern detection</li>
                  </ul>
                </div>
              ) : null}

              <Link
                href={`/app?tab=${showcaseTab}`}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20"
              >
                Open {showcaseTab === "daily" ? "Daily Journal" : showcaseTab === "journal" ? "Trade Journal" : showcaseTab === "calendar" ? "P&L Calendar" : "Analytics"} <ArrowRight size={14} />
              </Link>
            </div>

            {/* Right interactive preview panel */}
            <div className="rounded-2xl border border-[#1e2a3f] bg-[#101827] p-5 sm:p-6 lg:col-span-8">
              {showcaseTab === "calendar" ? (
                <PnlCalendar
                  month={calMonth}
                  onMonthChange={setCalMonth}
                  days={snapshot.dailyPnl}
                  onSelectDay={setSelectedCalDay}
                />
              ) : null}

              {showcaseTab === "journal" ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1e2a3f] text-[10px] uppercase tracking-wider text-[#64748b]">
                        <th className="pb-2.5 pr-3 font-medium">Date</th>
                        <th className="px-3 pb-2.5 font-medium">Symbol</th>
                        <th className="px-3 pb-2.5 font-medium">Side</th>
                        <th className="px-3 pb-2.5 text-right font-medium">Entry → Exit</th>
                        <th className="px-3 pb-2.5 font-medium">Tags</th>
                        <th className="px-3 pb-2.5 text-right font-medium">P&amp;L</th>
                        <th className="pb-2.5 pl-3 text-right font-medium">R</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#182336]">
                      {snapshot.recentTrades.map((t) => (
                        <tr key={t.id} className="transition hover:bg-[#162238]/60">
                          <td className="tabular whitespace-nowrap py-3 pr-3 text-[#94a3b8]">
                            {new Date(t.entryAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              timeZone: "UTC",
                            })}
                          </td>
                          <td className="px-3 py-3 font-semibold text-white">{t.symbol}</td>
                          <td className="px-3 py-3"><DirectionBadge direction={t.direction} /></td>
                          <td className="tabular whitespace-nowrap px-3 py-3 text-right text-[#94a3b8]">
                            {formatPrice(t.entryPrice)} → {formatPrice(t.exitPrice)}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              {t.tags.slice(0, 2).map((tag) => (
                                <Badge key={tag.name} color={tag.color} dot>{tag.name}</Badge>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right"><PnlText value={t.pnl} /></td>
                          <td className="py-3 pl-3 text-right"><RText value={t.rMultiple} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {showcaseTab === "daily" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e2a3f] pb-4">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Saved Daily Entry</div>
                      <h4 className="mt-0.5 text-lg font-bold text-white">
                        {snapshot.sampleNote
                          ? new Date(`${snapshot.sampleNote.noteDate}T00:00:00Z`).toLocaleDateString("en-US", {
                              weekday: "long",
                              month: "long",
                              day: "numeric",
                              year: "numeric",
                              timeZone: "UTC",
                            })
                          : "Session Reflection"}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge color="#38bdf8">{snapshot.sampleNote?.mood ?? "Focused"}</Badge>
                      <Badge color="#f59e0b">Discipline {snapshot.sampleNote?.mindsetRating ?? 4}/5</Badge>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#24334b] bg-[#0b1220] p-5 text-sm leading-relaxed text-[#cbd5e8] whitespace-pre-line">
                    {snapshot.sampleNote?.content ??
                      "Pre-market: Identified overnight liquidity levels and capped risk at 1%. Waited for London confirmation before entering."}
                  </div>
                  {snapshot.sampleNote?.lessons ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3 text-xs text-[#dbe4f3]">
                      <Sparkles size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                      <div>
                        <span className="font-semibold text-emerald-300">Key lesson: </span>
                        {snapshot.sampleNote.lessons}
                      </div>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg border border-[#1c2940] bg-[#0c1321] py-3">
                      <div className="tabular text-lg font-bold text-white">{snapshot.noteCount}</div>
                      <div className="text-[10px] uppercase text-[#64748b]">Saved notes</div>
                    </div>
                    <div className="rounded-lg border border-[#1c2940] bg-[#0c1321] py-3">
                      <div className="tabular text-lg font-bold text-white">{snapshot.tagCount}</div>
                      <div className="text-[10px] uppercase text-[#64748b]">Active tags</div>
                    </div>
                    <div className="rounded-lg border border-[#1c2940] bg-[#0c1321] py-3">
                      <div className="tabular text-lg font-bold text-emerald-400">Auto</div>
                      <div className="text-[10px] uppercase text-[#64748b]">Save status</div>
                    </div>
                  </div>
                </div>
              ) : null}

              {showcaseTab === "analytics" ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">Performance breakdown</span>
                      <Segmented
                        size="xs"
                        value={analyticsSplit}
                        onChange={setAnalyticsSplit}
                        options={[
                          { value: "tags", label: "Tags" },
                          { value: "symbols", label: "Symbols" },
                        ]}
                      />
                    </div>
                    <HorizontalBreakdown
                      rows={analyticsSplit === "tags" ? snapshot.byTag : snapshot.bySymbol}
                      maxRows={7}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="text-sm font-semibold text-white">TradePilot insights</div>
                    {snapshot.insights.slice(0, 3).map((insight) => (
                      <div
                        key={insight.id}
                        className={`rounded-xl border px-3.5 py-3 ${
                          insight.tone === "positive"
                            ? "border-emerald-500/20 bg-emerald-500/[0.06]"
                            : insight.tone === "negative"
                              ? "border-rose-500/20 bg-rose-500/[0.06]"
                              : "border-sky-500/20 bg-sky-500/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Lightbulb
                            size={13}
                            className={
                              insight.tone === "negative"
                                ? "text-rose-400"
                                : insight.tone === "positive"
                                  ? "text-emerald-400"
                                  : "text-sky-400"
                            }
                          />
                          {insight.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#94a3b8]">
                          {insight.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="border-t border-[#1a2538] bg-[#0a101b]/70 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">
              Built for consistency
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Everything behind every trade, organized.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#8fa0bc] sm:text-base">
              Less time wrangling spreadsheets. More clarity on your setups, risk, and psychology.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="group rounded-2xl border border-[#1e2a3f] bg-[#101827] p-6 transition hover:border-[#2e4366] hover:bg-[#131d2f]"
                >
                  <div
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/5"
                    style={{ backgroundColor: `${f.color}18`, color: f.color }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8fa0bc]">{f.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="workflow" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">
              Simple workflow
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Build a repeatable review habit.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.num} className="relative rounded-2xl border border-[#1e2a3f] bg-[#101827] p-6">
                <span className="tabular inline-flex rounded-lg border border-sky-400/20 bg-sky-500/10 px-2.5 py-1 text-xs font-bold text-sky-300">
                  {s.num}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#8fa0bc]">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-[#1a2538] bg-[#0a101b]/70 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">
              Trader stories
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              How disciplined traders use TradePilot.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <div
                key={item.name}
                className="flex flex-col justify-between rounded-2xl border border-[#1e2a3f] bg-[#101827] p-6"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={14} className="fill-amber-400" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#cbd5e8]">&ldquo;{item.quote}&rdquo;</p>
                </div>
                <div className="mt-5 border-t border-[#1e2a3f] pt-4">
                  <div className="text-sm font-semibold text-white">{item.name}</div>
                  <div className="text-xs text-[#64748b]">{item.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">
              Pricing
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Start free. Grow at your own pace.
            </h2>
            <p className="mt-3 text-sm text-[#8fa0bc]">
              Journal every trade for free. Unlock advanced automation plans as your workflow expands.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#24334b] bg-[#0b1220] p-1">
              <button
                type="button"
                onClick={() => setYearly(false)}
                className={`rounded-lg px-4 py-1.5 text-xs font-medium transition ${
                  !yearly ? "bg-[#1d2c45] text-white" : "text-[#7c8ba6] hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setYearly(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-medium transition ${
                  yearly ? "bg-[#1d2c45] text-white" : "text-[#7c8ba6] hover:text-white"
                }`}
              >
                Yearly
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Save 33%
                </span>
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Free */}
            <div className="flex flex-col rounded-2xl border border-[#1e2a3f] bg-[#101827] p-7">
              <div className="text-sm font-semibold text-white">Free</div>
              <p className="mt-1 text-xs text-[#7c8ba6]">Build your daily trading routine, free forever.</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="tabular text-4xl font-bold text-white">$0</span>
                <span className="text-xs text-[#64748b]">/month</span>
              </div>
              <ul className="mt-6 flex-1 space-y-3 text-xs text-[#cbd5e8]">
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Full trade &amp; daily journal</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> P&amp;L calendar heatmap</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Tags, screenshots &amp; templates</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> CSV import &amp; export</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Equity &amp; drawdown reports</li>
              </ul>
              <Link
                href="/app"
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#2b3a55] bg-[#141e30] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-sky-400/50 hover:bg-[#1a2740]"
              >
                Launch Free <ArrowRight size={15} />
              </Link>
            </div>

            {/* Pro */}
            <div className="relative flex flex-col rounded-2xl border border-sky-400/45 bg-gradient-to-b from-[#132238] to-[#0f1829] p-7 shadow-[0_20px_60px_rgba(56,189,248,0.12)]">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Pro</span>
                <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Most Popular
                </span>
              </div>
              <p className="mt-1 text-xs text-[#8fa0bc]">Understand your performance and refine your edge.</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="tabular text-4xl font-bold text-white">{yearly ? "$19" : "$29"}</span>
                <span className="text-xs text-[#7c8ba6]">/month</span>
              </div>
              <p className="mt-1 text-[11px] text-[#64748b]">
                {yearly ? "$228 billed yearly · Preview pricing" : "Billed monthly · Preview pricing"}
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-xs text-[#dbe4f3]">
                <li className="flex items-center gap-2"><Check size={14} className="text-sky-400" /> Everything in Free</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-sky-400" /> Unlimited broker accounts</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-sky-400" /> Automated broker sync (roadmap)</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-sky-400" /> AI trade-review assistant (roadmap)</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-sky-400" /> Custom alert rules &amp; digests</li>
              </ul>
              <Link
                href="/app"
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#04101d] shadow-[0_8px_24px_rgba(56,189,248,0.28)] transition hover:brightness-110"
              >
                Try Workspace Now <ArrowRight size={15} />
              </Link>
            </div>

            {/* Elite */}
            <div className="flex flex-col rounded-2xl border border-[#1e2a3f] bg-[#101827] p-7">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Elite</span>
                <span className="rounded-full border border-[#2b3a55] bg-[#172237] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">
                  Coming Soon
                </span>
              </div>
              <p className="mt-1 text-xs text-[#7c8ba6]">Precision tooling for full-time &amp; desk traders.</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="tabular text-4xl font-bold text-white">{yearly ? "$79" : "$99"}</span>
                <span className="text-xs text-[#64748b]">/month</span>
              </div>
              <ul className="mt-6 flex-1 space-y-3 text-xs text-[#cbd5e8]">
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Everything in Pro</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Multi-seat prop &amp; team desks</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Historical replay &amp; backtesting</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Tick-level execution analytics</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-emerald-400" /> Priority onboarding support</li>
              </ul>
              <Link
                href="/app"
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#24334b] bg-[#0c1321] px-4 py-2.5 text-sm font-medium text-[#94a3b8] transition hover:border-[#365077] hover:text-white"
              >
                Explore Free Version
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-[#1a2538] bg-[#0a101b]/70 py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">FAQ</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Questions before you start.
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-[#1e2a3f] bg-[#101827] transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white hover:bg-[#141e30]/70"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={17}
                      className={`shrink-0 text-[#7c8ba6] transition-transform ${open ? "rotate-180 text-sky-400" : ""}`}
                    />
                  </button>
                  {open ? (
                    <div className="border-t border-[#1e2a3f] px-5 py-4 text-sm leading-relaxed text-[#94a3b8]">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-sky-400/25 bg-gradient-to-br from-[#0f2036] via-[#0c1626] to-[#0a1320] px-6 py-14 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-12">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[480px] -translate-x-1/2 rounded-full bg-sky-400/15 blur-[90px]" />
            <div className="relative">
              <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-cyan-500 text-[#04101d] shadow-[0_8px_24px_rgba(56,189,248,0.3)]">
                <Waves size={24} strokeWidth={2.4} />
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Make TradePilot your home for trading.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#94a3b8] sm:text-base">
                Open your pre-seeded workspace right now, log a trade, write a session note, and explore your live P&amp;L analytics.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-6 py-3 text-sm font-semibold text-[#04101d] shadow-[0_10px_30px_rgba(56,189,248,0.28)] transition hover:brightness-110"
                >
                  Open Live Journal <ArrowRight size={16} />
                </Link>
                <Link
                  href="/app?tab=analytics"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#2b3a55] bg-[#101827] px-6 py-3 text-sm font-medium text-[#dbe4f3] transition hover:border-sky-400/50 hover:bg-[#162238]"
                >
                  <Activity size={15} className="text-sky-400" /> View Analytics
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-[11px] text-[#64748b]">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck size={13} className="text-sky-400" /> Local PostgreSQL storage</span>
                <span className="inline-flex items-center gap-1.5"><Layers size={13} className="text-sky-400" /> Installable as desktop app</span>
                <span className="inline-flex items-center gap-1.5"><Download size={13} className="text-sky-400" /> One-click CSV export</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1a2538] bg-[#080d17] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-cyan-500 text-[#04101d]">
                  <Waves size={18} strokeWidth={2.4} />
                </div>
                <span className="text-sm font-bold text-white">TradePilot</span>
              </Link>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#64748b]">
                Trading journal, P&amp;L calendar, and performance analytics designed for disciplined traders.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">Workspace</h4>
              <ul className="mt-3 space-y-2 text-xs text-[#64748b]">
                <li><Link href="/app" className="hover:text-white">Overview Dashboard</Link></li>
                <li><Link href="/app?tab=journal" className="hover:text-white">Trade Journal</Link></li>
                <li><Link href="/app?tab=daily" className="hover:text-white">Daily Journal</Link></li>
                <li><Link href="/app?tab=calendar" className="hover:text-white">P&amp;L Calendar</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">Analytics</h4>
              <ul className="mt-3 space-y-2 text-xs text-[#64748b]">
                <li><Link href="/app?tab=analytics" className="hover:text-white">Reports &amp; Insights</Link></li>
                <li><Link href="/app?tab=accounts" className="hover:text-white">Trading Accounts</Link></li>
                <li><Link href="/app?tab=settings" className="hover:text-white">Tags &amp; Templates</Link></li>
                <li><a href="/api/export" className="hover:text-white">Export CSV</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">Website</h4>
              <ul className="mt-3 space-y-2 text-xs text-[#64748b]">
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#showcase" className="hover:text-white">Product Showcase</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><a href="#faq" className="hover:text-white">FAQ</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#182336] pt-6 text-[11px] text-[#5c6b86]">
            <span>© {new Date().getUTCFullYear()} TradePilot. Built for analysis and journaling.</span>
            <span>Not financial advice. Trading involves risk.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HeroKpi({
  label,
  value,
  sub,
  positive,
}: {
  label: string;
  value: string;
  sub: string;
  positive: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#1e2a3f] bg-[#101827] px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#64748b]">{label}</span>
        <Target size={13} className={positive ? "text-emerald-400" : "text-rose-400"} />
      </div>
      <div className={`tabular mt-1 text-xl font-bold ${positive ? "text-white" : "text-rose-300"}`}>
        {value}
      </div>
      <div className="mt-0.5 truncate text-[10px] text-[#64748b]">{sub}</div>
    </div>
  );
}
