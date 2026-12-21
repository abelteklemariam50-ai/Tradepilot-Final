"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, BarChart3, BookOpenText, CalendarDays, ChevronDown, LayoutDashboard,
  Menu, NotebookPen, Plus, Settings2, Wallet, Waves, X,
} from "lucide-react";
import { dateKey } from "@/lib/trade-math";
import type { DateRange, Trade, WorkspaceData } from "@/lib/types";
import { AccountsPage } from "./AccountsPage";
import { AnalyticsPage } from "./AnalyticsPage";
import { CalendarPage } from "./CalendarPage";
import { Dashboard } from "./Dashboard";
import { DailyJournal } from "./DailyJournal";
import { Journal } from "./Journal";
import { SettingsPage } from "./SettingsPage";
import { TradeDetailDrawer } from "./TradeDetailDrawer";
import { TradeModal } from "./TradeModal";

export type TabKey = "dashboard" | "journal" | "daily" | "calendar" | "analytics" | "accounts" | "settings";

const NAV: { key: TabKey; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { key: "dashboard", label: "Overview", icon: LayoutDashboard },
  { key: "journal", label: "Trade Journal", icon: BookOpenText },
  { key: "daily", label: "Daily Journal", icon: NotebookPen },
  { key: "calendar", label: "P&L Calendar", icon: CalendarDays },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "accounts", label: "Accounts", icon: Wallet },
  { key: "settings", label: "Settings", icon: Settings2 },
];

const ALL_RANGE: DateRange = { key: "all", from: null, to: null };

export function Workspace({
  initialData,
  initialTab = "dashboard",
}: {
  initialData: WorkspaceData;
  initialTab?: TabKey;
}) {
  const [data, setData] = useState<WorkspaceData>(initialData);
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [accountId, setAccountId] = useState<number | "all">("all");
  const [accountMenu, setAccountMenu] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [dashboardRange, setDashboardRange] = useState<DateRange>(ALL_RANGE);
  const [journalRange, setJournalRange] = useState<DateRange>(ALL_RANGE);
  const [analyticsRange, setAnalyticsRange] = useState<DateRange>(ALL_RANGE);
  const [selectedTradeId, setSelectedTradeId] = useState<number | null>(null);
  const [tradeModal, setTradeModal] = useState<{ open: boolean; trade: Trade | null }>({ open: false, trade: null });
  const [dailyDate, setDailyDate] = useState<string>(() => dateKey(new Date()));
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/bootstrap", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to refresh data");
    setData(await res.json());
  }, []);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const api = useCallback(
    async (url: string, method: string, body?: Record<string, unknown>) => {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error ?? "Something went wrong", "error");
        throw new Error(json.error ?? "Request failed");
      }
      await refresh();
      return json;
    },
    [notify, refresh],
  );

  // Keyboard shortcut: N for new trade
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (tradeModal.open || selectedTradeId !== null) return;
      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey) {
        setTradeModal({ open: true, trade: null });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tradeModal.open, selectedTradeId]);

  const selectedTrade = useMemo(
    () => data.trades.find((t) => t.id === selectedTradeId) ?? null,
    [data.trades, selectedTradeId],
  );
  const activeAccount = data.accounts.find((a) => a.id === accountId);

  function goTo(next: string) {
    setTab(next as TabKey);
    setMobileNav(false);
  }

  function openDay(date: string) {
    setDailyDate(date);
    setTab("daily");
    setMobileNav(false);
  }

  async function saveTrade(payload: Record<string, unknown>, id?: number) {
    const wasEdit = Boolean(id);
    await api(id ? `/api/trades/${id}` : "/api/trades", id ? "PATCH" : "POST", payload);
    notify(wasEdit ? "Trade updated" : "Trade logged");
  }

  async function deleteTrade(id: number) {
    await api(`/api/trades/${id}`, "DELETE");
    setSelectedTradeId(null);
    notify("Trade deleted");
  }

  async function patchTrade(id: number, payload: Record<string, unknown>) {
    await api(`/api/trades/${id}`, "PATCH", { ...payload, partial: true });
  }

  async function saveDailyNote(payload: Record<string, unknown>) {
    await api("/api/daily-notes", "PUT", payload);
  }

  async function saveAccount(payload: Record<string, unknown>, id?: number) {
    await api(id ? `/api/accounts/${id}` : "/api/accounts", id ? "PATCH" : "POST", payload);
    notify(id ? "Account updated" : "Account created");
  }

  async function deleteAccount(id: number) {
    await api(`/api/accounts/${id}`, "DELETE");
    if (accountId === id) setAccountId("all");
    notify("Account deleted");
  }

  async function saveTag(payload: Record<string, unknown>, id?: number) {
    await api(id ? `/api/tags/${id}` : "/api/tags", id ? "PATCH" : "POST", payload);
    notify(id ? "Tag updated" : "Tag created");
  }

  async function deleteTag(id: number) {
    await api(`/api/tags/${id}`, "DELETE");
    notify("Tag deleted");
  }

  async function saveTemplate(payload: Record<string, unknown>) {
    await api("/api/templates", "POST", payload);
    notify("Template created");
  }

  async function deleteTemplate(id: number) {
    await api(`/api/templates/${id}`, "DELETE");
    notify("Template deleted");
  }

  async function importCsv(csv: string) {
    const payload = accountId === "all" ? {} : { accountId };
    const res = await api("/api/import", "POST", { ...payload, csv });
    notify(`Imported ${res.imported} trades`);
    return { imported: res.imported as number, errors: (res.errors ?? []) as string[] };
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link
        href="/"
        className="group flex items-center gap-3 px-5 py-5 transition hover:opacity-95"
        title="Back to TradePilot website"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 text-[#04101d] shadow-[0_6px_20px_rgba(56,189,248,0.28)]">
          <Waves size={22} strokeWidth={2.4} />
        </div>
        <div>
          <div className="text-[15px] font-bold tracking-tight text-white">TradePilot</div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-[#5c6b86] group-hover:text-sky-400">
            Trade with clarity
          </div>
        </div>
      </Link>

      <nav className="flex-1 space-y-1 px-3">
        <div className="px-3 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4f5f7a]">
          Workspace
        </div>
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => goTo(item.key)}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${
                active
                  ? "border border-sky-400/20 bg-gradient-to-r from-sky-500/18 to-sky-500/[0.04] text-sky-300"
                  : "border border-transparent text-[#8796b0] hover:bg-[#141e30] hover:text-[#e8eef8]"
              }`}
            >
              <Icon size={17} className={active ? "text-sky-400" : "text-[#5c6b86] group-hover:text-[#94a3b8]"} />
              <span className="flex-1">{item.label}</span>
              {active ? <span className="h-1.5 w-1.5 rounded-full bg-sky-400" /> : null}
            </button>
          );
        })}
      </nav>

      <div className="space-y-3 p-3">
        <div className="rounded-xl border border-[#1e2a3f] bg-[#0c1321] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748b]">Journal streak</span>
            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">Active</span>
          </div>
          <div className="tabular mt-2 text-lg font-bold text-white">{data.dailyNotes.length} reflections</div>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#64748b]">
            Review your notes before the next session to keep your edge sharp.
          </p>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg border border-[#1e2a3f] bg-[#101827] px-3 py-2 text-[11px] font-medium text-[#8796b0] transition hover:border-[#365077] hover:text-white"
        >
          <ArrowLeft size={13} /> Back to website
        </Link>
        <div className="flex items-center justify-between px-2 pb-1 text-[10px] text-[#4f5f7a]">
          <span>Press <kbd className="rounded border border-[#26354e] bg-[#141e30] px-1.5 py-0.5 text-[#8796b0]">N</kbd> to log a trade</span>
          <span>v1.0</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070b14] text-[#e8eef8]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] border-r border-[#1a2538] bg-[#0b111d] lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileNav ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-[#03060d]/75 backdrop-blur-sm" onClick={() => setMobileNav(false)} />
          <div className="relative w-[250px] border-r border-[#263651] bg-[#0b111d]">
            <button type="button" onClick={() => setMobileNav(false)} className="absolute right-3 top-4 rounded-lg p-1.5 text-[#8796b0] hover:text-white">
              <X size={18} />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[236px]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#1a2538] bg-[#0b111d]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              className="rounded-lg border border-[#24334b] bg-[#141e30] p-2 text-[#94a3b8] lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenu((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg border border-[#24334b] bg-[#101827] px-3 py-2 text-xs font-semibold text-[#e8eef8] transition hover:border-[#365077]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: activeAccount?.color ?? "#38bdf8" }}
                />
                <span>{activeAccount?.name ?? "All Accounts"}</span>
                <ChevronDown size={14} className="text-[#7c8ba6]" />
              </button>
              {accountMenu ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setAccountMenu(false)} />
                  <div className="absolute left-0 top-full z-20 mt-2 w-60 rounded-xl border border-[#263651] bg-[#101827] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                    <button
                      type="button"
                      onClick={() => { setAccountId("all"); setAccountMenu(false); }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-[#1b2740] ${accountId === "all" ? "text-sky-300" : "text-[#cbd5e8]"}`}
                    >
                      <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> All Accounts</span>
                      {accountId === "all" ? <span className="text-sky-400">✓</span> : null}
                    </button>
                    <div className="my-1 border-t border-[#1e2a3f]" />
                    {data.accounts.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => { setAccountId(a.id); setAccountMenu(false); }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-[#1b2740] ${accountId === a.id ? "text-sky-300" : "text-[#cbd5e8]"}`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
                          <span className="truncate">{a.name}</span>
                        </span>
                        {accountId === a.id ? <span className="text-sky-400">✓</span> : null}
                      </button>
                    ))}
                    <div className="my-1 border-t border-[#1e2a3f]" />
                    <button
                      type="button"
                      onClick={() => { setAccountMenu(false); goTo("accounts"); }}
                      className="w-full rounded-lg px-3 py-2 text-left text-[11px] text-sky-400 hover:bg-[#1b2740]"
                    >
                      Manage accounts →
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/[0.07] px-2.5 py-1 text-[10px] font-medium text-emerald-400 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Synced
            </span>
            <button type="button" onClick={() => setTradeModal({ open: true, trade: null })} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-400 px-3 py-2 text-xs font-semibold text-[#04101d] shadow-[0_6px_20px_rgba(56,189,248,0.22)] transition hover:brightness-110">
              <Plus size={15} /> <span className="hidden sm:inline">Log trade</span>
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2b3a55] bg-gradient-to-br from-[#24334b] to-[#172237] text-[11px] font-bold text-sky-300" title="Trader workspace">
              TW
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1560px] px-4 py-6 sm:px-6 lg:px-8">
          {tab === "dashboard" ? (
            <Dashboard
              data={data}
              accountId={accountId}
              range={dashboardRange}
              onRangeChange={setDashboardRange}
              onSelectTrade={setSelectedTradeId}
              onSelectDay={openDay}
              onNewTrade={() => setTradeModal({ open: true, trade: null })}
              onNavigate={goTo}
            />
          ) : null}
          {tab === "journal" ? (
            <Journal
              data={data}
              accountId={accountId}
              range={journalRange}
              onRangeChange={setJournalRange}
              onSelectTrade={setSelectedTradeId}
              onNewTrade={() => setTradeModal({ open: true, trade: null })}
              onImport={importCsv}
            />
          ) : null}
          {tab === "daily" ? (
            <DailyJournal
              key={`${accountId}-${dailyDate}`}
              data={data}
              accountId={accountId}
              selectedDate={dailyDate}
              onDateChange={setDailyDate}
              onSaveNote={saveDailyNote}
              onDeleteNote={async (id) => { await api(`/api/daily-notes?id=${id}`, "DELETE"); notify("Daily note deleted"); }}
              onSelectTrade={setSelectedTradeId}
              onNewTrade={() => setTradeModal({ open: true, trade: null })}
            />
          ) : null}
          {tab === "calendar" ? (
            <CalendarPage
              data={data}
              accountId={accountId}
              onSelectDay={openDay}
              onSelectTrade={setSelectedTradeId}
            />
          ) : null}
          {tab === "analytics" ? (
            <AnalyticsPage
              data={data}
              accountId={accountId}
              range={analyticsRange}
              onRangeChange={setAnalyticsRange}
            />
          ) : null}
          {tab === "accounts" ? (
            <AccountsPage data={data} onSave={saveAccount} onDelete={deleteAccount} />
          ) : null}
          {tab === "settings" ? (
            <SettingsPage
              data={data}
              onSaveTag={saveTag}
              onDeleteTag={deleteTag}
              onSaveTemplate={saveTemplate}
              onDeleteTemplate={deleteTemplate}
              onImport={importCsv}
            />
          ) : null}
        </main>
      </div>

      {tradeModal.open ? (
        <TradeModal
          key={tradeModal.trade ? `edit-${tradeModal.trade.id}` : "new"}
          open
          trade={tradeModal.trade}
          accounts={data.accounts}
          tags={data.tags}
          templates={data.templates}
          defaultAccountId={accountId}
          onClose={() => setTradeModal({ open: false, trade: null })}
          onSave={saveTrade}
          onDelete={deleteTrade}
        />
      ) : null}

      {selectedTrade ? (
        <TradeDetailDrawer
          key={selectedTrade.id}
          trade={selectedTrade}
          allTrades={data.trades}
          tags={data.tags}
          templates={data.templates}
          onPatch={patchTrade}
          onEdit={(t) => {
            setSelectedTradeId(null);
            setTradeModal({ open: true, trade: t });
          }}
          onDelete={deleteTrade}
          onClose={() => setSelectedTradeId(null)}
          onNavigate={setSelectedTradeId}
        />
      ) : null}

      {toast ? (
        <div className={`animate-fade-in fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur ${
          toast.tone === "error"
            ? "border-rose-500/40 bg-rose-950/90 text-rose-200"
            : "border-emerald-500/30 bg-[#0d1f20]/95 text-emerald-300"
        }`}>
          <span className={`h-2 w-2 rounded-full ${toast.tone === "error" ? "bg-rose-400" : "bg-emerald-400"}`} />
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
