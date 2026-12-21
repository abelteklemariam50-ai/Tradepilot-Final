"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowDown, ArrowUp, ArrowUpDown, Download, FileText, Filter, Image as ImageIcon,
  PenLine, Plus, Search, Star, Upload, X,
} from "lucide-react";
import { filterTradesByRange } from "@/lib/analytics";
import { formatDuration, formatPrice, formatSignedMoney } from "@/lib/trade-math";
import type { DateRange, WorkspaceData } from "@/lib/types";
import { RangePicker } from "./Dashboard";
import {
  Badge, btnGhost, btnPrimary, DirectionBadge, EmptyState, inputClass,
  Modal, Panel, PnlText, RText,
} from "./ui";

type SortKey = "entryAt" | "symbol" | "direction" | "entryPrice" | "exitPrice" | "lotSize" | "pnl" | "rMultiple" | "rating";

export function Journal({
  data,
  accountId,
  range,
  onRangeChange,
  onSelectTrade,
  onNewTrade,
  onImport,
}: {
  data: WorkspaceData;
  accountId: number | "all";
  range: DateRange;
  onRangeChange: (r: DateRange) => void;
  onSelectTrade: (id: number) => void;
  onNewTrade: () => void;
  onImport: (csv: string) => Promise<{ imported: number; errors: string[] }>;
}) {
  const [search, setSearch] = useState("");
  const [direction, setDirection] = useState("all");
  const [symbol, setSymbol] = useState("all");
  const [tagId, setTagId] = useState("all");
  const [result, setResult] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("entryAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [limit, setLimit] = useState(40);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const currency =
    accountId === "all" ? "USD" : data.accounts.find((a) => a.id === accountId)?.currency ?? "USD";

  const symbols = useMemo(
    () => [...new Set(data.trades.map((t) => t.symbol))].sort(),
    [data.trades],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = data.trades.filter((t) => {
      if (accountId !== "all" && t.accountId !== accountId) return false;
      if (direction !== "all" && t.direction !== direction) return false;
      if (symbol !== "all" && t.symbol !== symbol) return false;
      if (tagId !== "all" && !t.tagIds.includes(Number(tagId))) return false;
      if (result === "wins" && t.pnl <= 0) return false;
      if (result === "losses" && t.pnl >= 0) return false;
      if (q && !`${t.symbol} ${t.notes} ${t.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const ranged = filterTradesByRange(filtered, range);
    return ranged.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "entryAt") cmp = +new Date(a.entryAt) - +new Date(b.entryAt);
      else if (sortKey === "symbol") cmp = a.symbol.localeCompare(b.symbol);
      else if (sortKey === "direction") cmp = a.direction.localeCompare(b.direction);
      else if (sortKey === "rating") cmp = (a.rating ?? -1) - (b.rating ?? -1);
      else cmp = (a[sortKey] as number) - (b[sortKey] as number);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [data.trades, accountId, direction, symbol, tagId, result, search, range, sortKey, sortDir]);

  const filteredPnl = rows.reduce((s, t) => s + t.pnl, 0);
  const filteredWins = rows.filter((t) => t.pnl > 0).length;
  const activeFilters = direction !== "all" || symbol !== "all" || tagId !== "all" || result !== "all" || search.trim() !== "" || range.key !== "all";

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "symbol" || key === "direction" ? "asc" : "desc");
    }
  }

  function clearFilters() {
    setSearch(""); setDirection("all"); setSymbol("all"); setTagId("all"); setResult("all");
    onRangeChange({ key: "all", from: null, to: null });
  }

  async function handleImport() {
    setImporting(true);
    try {
      const res = await onImport(csvText);
      setImportResult(res);
      if (res.imported > 0) { setCsvText(""); setImportOpen(false); }
    } finally {
      setImporting(false);
    }
  }

  function csvHeader(key: SortKey, label: string, align: "left" | "right" | "center" = "left") {
    const active = sortKey === key;
    return (
      <th
        className={`whitespace-nowrap px-3 py-2.5 text-[10px] font-medium uppercase tracking-wider ${
          align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left"
        }`}
      >
        <button
          type="button"
          onClick={() => toggleSort(key)}
          className={`inline-flex items-center gap-1 transition hover:text-sky-300 ${active ? "text-sky-400" : "text-[#64748b]"}`}
        >
          {label}
          {active ? sortDir === "asc" ? <ArrowUp size={11} /> : <ArrowDown size={11} /> : <ArrowUpDown size={10} className="opacity-40" />}
        </button>
      </th>
    );
  }

  const exportUrl = `/api/export${accountId !== "all" ? `?accountId=${accountId}` : ""}`;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Trade Journal</h1>
          <p className="mt-1 text-xs text-[#7c8ba6]">
            {rows.length} trade{rows.length !== 1 ? "s" : ""} ·{" "}
            <span className={filteredPnl >= 0 ? "text-emerald-400" : "text-rose-400"}>
              {formatSignedMoney(filteredPnl, currency)} net
            </span>{" "}
            · {rows.length ? ((filteredWins / rows.length) * 100).toFixed(1) : "0.0"}% win rate
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btnGhost} onClick={() => { setImportResult(null); setImportOpen(true); }}>
            <Upload size={14} /> Import CSV
          </button>
          <a href={exportUrl} className={btnGhost}><Download size={14} /> Export</a>
          <button type="button" className={btnPrimary} onClick={onNewTrade}><Plus size={15} /> Log trade</button>
        </div>
      </div>

      <Panel padded={false}>
        <div className="flex flex-wrap items-center gap-2 border-b border-[#1e2a3f] p-3.5">
          <div className="relative min-w-[190px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5c6b86]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol, notes, ID..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)} className={`${inputClass} w-auto min-w-[110px]`}>
            <option value="all">All symbols</option>
            {symbols.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={direction} onChange={(e) => setDirection(e.target.value)} className={`${inputClass} w-auto`}>
            <option value="all">Both sides</option>
            <option value="long">Long only</option>
            <option value="short">Short only</option>
          </select>
          <select value={result} onChange={(e) => setResult(e.target.value)} className={`${inputClass} w-auto`}>
            <option value="all">All results</option>
            <option value="wins">Winners</option>
            <option value="losses">Losers</option>
          </select>
          <select value={tagId} onChange={(e) => setTagId(e.target.value)} className={`${inputClass} w-auto max-w-[160px]`}>
            <option value="all">All tags</option>
            {data.tags.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <RangePicker range={range} onChange={onRangeChange} />
          {activeFilters ? (
            <button type="button" onClick={clearFilters} className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10">
              <X size={13} /> Clear
            </button>
          ) : null}
        </div>

        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-xs">
              <thead className="bg-[#0c1321]">
                <tr className="border-b border-[#1e2a3f]">
                  {csvHeader("entryAt", "Date")}
                  {csvHeader("symbol", "Symbol")}
                  {csvHeader("direction", "Side")}
                  {csvHeader("entryPrice", "Entry", "right")}
                  {csvHeader("exitPrice", "Exit", "right")}
                  {csvHeader("lotSize", "Size", "right")}
                  <th className="px-3 py-2.5 text-right text-[10px] font-medium uppercase tracking-wider text-[#64748b]">Time</th>
                  {csvHeader("pnl", "Net P&L", "right")}
                  {csvHeader("rMultiple", "R", "right")}
                  <th className="px-3 py-2.5 text-[10px] font-medium uppercase tracking-wider text-[#64748b]">Tags</th>
                  <th className="px-3 py-2.5 text-center text-[10px] font-medium uppercase tracking-wider text-[#64748b]">Journal</th>
                  {csvHeader("rating", "Score", "center")}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#182336]">
                {rows.slice(0, limit).map((t) => {
                  const tradeTags = t.tagIds
                    .map((id) => data.tags.find((tag) => tag.id === id))
                    .filter(Boolean);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => onSelectTrade(t.id)}
                      className="cursor-pointer transition hover:bg-[#162238]"
                    >
                      <td className="tabular whitespace-nowrap px-3 py-2.5 text-[#94a3b8]">
                        {new Date(t.entryAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit", timeZone: "UTC" })}
                        <span className="ml-1.5 text-[10px] text-[#5c6b86]">
                          {new Date(t.entryAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" })}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#e8eef8]">{t.symbol}</td>
                      <td className="px-3 py-2.5"><DirectionBadge direction={t.direction} /></td>
                      <td className="tabular px-3 py-2.5 text-right text-[#cbd5e8]">{formatPrice(t.entryPrice)}</td>
                      <td className="tabular px-3 py-2.5 text-right text-[#cbd5e8]">{formatPrice(t.exitPrice)}</td>
                      <td className="tabular px-3 py-2.5 text-right text-[#94a3b8]">{t.lotSize}</td>
                      <td className="tabular px-3 py-2.5 text-right text-[#64748b]">
                        {formatDuration((+new Date(t.exitAt) - +new Date(t.entryAt)) / 60000)}
                      </td>
                      <td className="px-3 py-2.5 text-right"><PnlText value={t.pnl} currency={currency} /></td>
                      <td className="px-3 py-2.5 text-right"><RText value={t.rMultiple} /></td>
                      <td className="px-3 py-2.5">
                        <div className="flex max-w-[210px] flex-wrap gap-1">
                          {tradeTags.slice(0, 3).map((tag) => tag ? <Badge key={tag.id} color={tag.color} dot>{tag.name}</Badge> : null)}
                          {tradeTags.length > 3 ? <Badge>+{tradeTags.length - 3}</Badge> : null}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1.5 text-[#5c6b86]">
                          {t.notes ? <PenLine size={13} className="text-sky-400/80" /> : null}
                          {t.screenshot ? <ImageIcon size={13} className="text-violet-400/80" /> : null}
                          {!t.notes && !t.screenshot ? "—" : null}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {t.rating ? <span className="text-[11px] text-amber-400">{"★".repeat(t.rating)}</span> : <span className="text-[#3d4d69]">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length > limit ? (
              <div className="flex justify-center border-t border-[#1e2a3f] py-3">
                <button type="button" className={btnGhost} onClick={() => setLimit((l) => l + 50)}>
                  Load more ({rows.length - limit} remaining)
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            icon={<Filter size={20} />}
            title="No trades match these filters"
            description="Try clearing filters or log a new trade to build your journal."
            action={<div className="flex gap-2">{activeFilters ? <button className={btnGhost} onClick={clearFilters}>Clear filters</button> : null}<button className={btnPrimary} onClick={onNewTrade}>Log trade</button></div>}
          />
        )}
      </Panel>

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import trades from CSV"
        subtitle="Map columns like Symbol, Direction, Entry Price, Exit Price, Entry Time, Exit Time, Lot Size, Stop Loss, Commission, Notes."
        width="max-w-xl"
      >
        <div className="space-y-4">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setCsvText(await file.text());
            }}
          />
          <button type="button" className={`${btnGhost} w-full`} onClick={() => fileRef.current?.click()}>
            <FileText size={15} /> Choose a .csv file
          </button>
          <textarea
            className={`${inputClass} min-h-[160px] font-mono text-[11px]`}
            placeholder={"Symbol,Direction,Entry Price,Exit Price,Entry Time,Exit Time,Lot Size,Stop Loss,Commission,Notes\nEURUSD,long,1.0842,1.0861,2026-04-01 08:15,2026-04-01 09:40,0.1,1.0828,1.2,London breakout"}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />
          {importResult ? (
            <div className="rounded-lg border border-[#24334b] bg-[#0b1220] p-3 text-xs">
              <div className="font-semibold text-emerald-400">Imported {importResult.imported} trades</div>
              {importResult.errors.length ? (
                <ul className="mt-1.5 space-y-0.5 text-rose-300">
                  {importResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              ) : null}
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <button type="button" className={btnGhost} onClick={() => setImportOpen(false)}>Cancel</button>
            <button type="button" className={btnPrimary} onClick={handleImport} disabled={!csvText.trim() || importing}>
              {importing ? "Importing..." : "Import trades"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
