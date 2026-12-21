"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, CalendarClock, Check, ChevronLeft, ImagePlus,
  Pencil, Sparkles, Trash2, X,
} from "lucide-react";
import { formatDuration, formatPrice, formatSignedMoney } from "@/lib/trade-math";
import type { JournalTemplate, Tag, TagGroup, Trade } from "@/lib/types";
import { DirectionBadge, RText } from "./ui";

const GROUP_LABELS: Record<TagGroup, string> = {
  strategy: "Strategy",
  mistake: "Mistake",
  execution: "Execution",
  psychology: "Psychology",
};

export function TradeDetailDrawer({
  trade,
  allTrades,
  tags,
  templates,
  onPatch,
  onEdit,
  onDelete,
  onClose,
  onNavigate,
}: {
  trade: Trade | null;
  allTrades: Trade[];
  tags: Tag[];
  templates: JournalTemplate[];
  onPatch: (id: number, payload: Record<string, unknown>) => Promise<void>;
  onEdit: (trade: Trade) => void;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
  onNavigate: (id: number) => void;
}) {
  const [notes, setNotes] = useState(() => trade?.notes ?? "");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sortedIds = useMemo(
    () => [...allTrades].sort((a, b) => +new Date(b.entryAt) - +new Date(a.entryAt)).map((t) => t.id),
    [allTrades],
  );
  const idx = trade ? sortedIds.indexOf(trade.id) : -1;
  const prevId = idx >= 0 && idx < sortedIds.length - 1 ? sortedIds[idx + 1] : null;
  const nextId = idx > 0 ? sortedIds[idx - 1] : null;

  useEffect(() => {
    if (!trade) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "TEXTAREA" || target.tagName === "INPUT")) return;
      if (e.key === "ArrowLeft" && prevId) onNavigate(prevId);
      if (e.key === "ArrowRight" && nextId) onNavigate(nextId);
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [trade, prevId, nextId, onNavigate, onClose]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  if (!trade) return null;

  function scheduleSave(value: string) {
    setNotes(value);
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (!trade) return;
      await onPatch(trade.id, { partial: true, notes: value });
      setSaveState("saved");
    }, 550);
  }

  async function toggleTag(tagId: number) {
    const next = trade!.tagIds.includes(tagId)
      ? trade!.tagIds.filter((id) => id !== tagId)
      : [...trade!.tagIds, tagId];
    await onPatch(trade!.id, { partial: true, tagIds: next });
  }

  async function uploadScreenshot(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = async () => {
      await onPatch(trade!.id, { partial: true, screenshot: String(reader.result) });
    };
    reader.readAsDataURL(file);
  }

  // Context: average result of other trades sharing a strategy tag
  const strategyTags = tags.filter(
    (t) => t.group === "strategy" && trade.tagIds.includes(t.id),
  );
  const comparable = allTrades.filter(
    (t) => t.id !== trade.id && t.tagIds.some((id) => strategyTags.some((s) => s.id === id)),
  );
  const setupAvg = comparable.length
    ? comparable.reduce((s, t) => s + t.pnl, 0) / comparable.length
    : null;
  const grossPnl =
    (trade.direction === "long" ? trade.exitPrice - trade.entryPrice : trade.entryPrice - trade.exitPrice) *
    trade.lotSize *
    (trade.symbol.startsWith("XAU") ? 100 : trade.symbol.startsWith("BTC") ? 1 : 100000);
  const duration = Math.max(0, (+new Date(trade.exitAt) - +new Date(trade.entryAt)) / 60000);
  const tradeTemplates = templates.filter((t) => t.category === "trade");

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#03060d]/65 backdrop-blur-[2px]">
      <div
        className="animate-slide-in flex h-full w-full max-w-[540px] flex-col border-l border-[#263651] bg-[#0d1422] shadow-[-20px_0_70px_rgba(0,0,0,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#1e2a3f] px-5 py-4">
          <div className="flex items-center gap-2">
            <button type="button" className={btnIcon} onClick={() => prevId && onNavigate(prevId)} disabled={!prevId} title="Previous trade (←)">
              <ArrowLeft size={16} />
            </button>
            <button type="button" className={btnIcon} onClick={() => nextId && onNavigate(nextId)} disabled={!nextId} title="Next trade (→)">
              <ArrowRight size={16} />
            </button>
            <span className="ml-1 text-[11px] text-[#64748b]">
              {idx >= 0 ? `${sortedIds.length - idx} / ${sortedIds.length}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" className={btnIcon} onClick={() => onEdit(trade)} title="Edit trade">
              <Pencil size={15} />
            </button>
            <button type="button" className={btnIcon} onClick={onClose} title="Close">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight text-white">{trade.symbol}</h2>
                <DirectionBadge direction={trade.direction} />
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#7c8ba6]">
                <CalendarClock size={13} />
                {new Date(trade.entryAt).toLocaleString("en-US", {
                  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
                })} UTC · {formatDuration(duration)}
              </p>
            </div>
            <div className="text-right">
              <div className={`tabular text-2xl font-bold ${trade.pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {formatSignedMoney(trade.pnl)}
              </div>
              <div className="mt-0.5 flex items-center justify-end gap-2">
                <RText value={trade.rMultiple} />
                {trade.rating ? (
                  <span className="text-xs text-amber-400">{"★".repeat(trade.rating)}</span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="Entry" value={formatPrice(trade.entryPrice)} />
            <Metric label="Exit" value={formatPrice(trade.exitPrice)} />
            <Metric label="Stop loss" value={trade.stopLoss ? formatPrice(trade.stopLoss) : "—"} />
            <Metric label="Take profit" value={trade.takeProfit ? formatPrice(trade.takeProfit) : "—"} />
            <Metric label="Size" value={String(trade.lotSize)} />
            <Metric label="Commission" value={formatSignedMoney(-trade.commission)} muted={!trade.commission} />
            <Metric label="Swap" value={formatSignedMoney(trade.swap)} muted={!trade.swap} />
            <Metric label="Gross P&L" value={formatSignedMoney(grossPnl)} />
          </div>

          {strategyTags.length && setupAvg !== null ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-sky-500/20 bg-sky-500/[0.06] px-3.5 py-3">
              <Sparkles size={15} className="mt-0.5 shrink-0 text-sky-400" />
              <p className="text-xs leading-relaxed text-[#b8c6dc]">
                Across <strong className="text-white">{comparable.length}</strong> other{" "}
                <strong className="text-sky-300">{strategyTags.map((t) => t.name).join(" / ")}</strong> trades, your
                average is <strong className={setupAvg >= 0 ? "text-emerald-400" : "text-rose-400"}>
                  {formatSignedMoney(setupAvg)}
                </strong>. This trade {trade.pnl > setupAvg ? "outperformed" : "underperformed"} your typical setup result.
              </p>
            </div>
          ) : null}

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8796b0]">Tags & labels</h3>
              <span className="text-[10px] text-[#5c6b86]">Click to toggle · auto-saved</span>
            </div>
            <div className="space-y-2.5">
              {(["strategy", "mistake", "execution", "psychology"] as TagGroup[]).map((group) => {
                const groupTags = tags.filter((t) => t.group === group);
                if (!groupTags.length) return null;
                return (
                  <div key={group} className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 w-[70px] text-[10px] uppercase tracking-wider text-[#5c6b86]">
                      {GROUP_LABELS[group]}
                    </span>
                    {groupTags.map((tag) => {
                      const active = trade.tagIds.includes(tag.id);
                      return (
                        <button
                          type="button"
                          key={tag.id}
                          onClick={() => toggleTag(tag.id)}
                          className="rounded-md border px-2 py-0.5 text-[11px] font-medium transition"
                          style={
                            active
                              ? { borderColor: `${tag.color}80`, backgroundColor: `${tag.color}24`, color: tag.color }
                              : { borderColor: "#24334b", backgroundColor: "#0b1220", color: "#64748b" }
                          }
                        >
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8796b0]">Trade notes</h3>
              <div className="flex items-center gap-2">
                {saveState === "saving" ? <span className="text-[10px] text-[#64748b]">Saving...</span> : null}
                {saveState === "saved" ? <span className="flex items-center gap-1 text-[10px] text-emerald-400"><Check size={11} /> Saved</span> : null}
                {tradeTemplates.length ? (
                  <select
                    className="rounded-md border border-[#24334b] bg-[#0b1220] px-2 py-1 text-[10px] text-[#94a3b8] outline-none"
                    defaultValue=""
                    onChange={(e) => {
                      const tpl = tradeTemplates.find((t) => String(t.id) === e.target.value);
                      if (tpl) scheduleSave(notes ? `${notes}\n\n${tpl.content}` : tpl.content);
                      e.target.value = "";
                    }}
                  >
                    <option value="">+ Template</option>
                    {tradeTemplates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>
            <textarea
              value={notes}
              onChange={(e) => scheduleSave(e.target.value)}
              placeholder="What was your thesis? Did you follow the plan? What will you repeat or avoid next time?"
              className="min-h-[170px] w-full rounded-lg border border-[#24334b] bg-[#0b1220] p-3 text-sm leading-relaxed text-[#e8eef8] outline-none placeholder:text-[#5c6b86] focus:border-sky-400/70"
            />
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8796b0]">Chart screenshot</h3>
              <button type="button" className="flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={13} /> {trade.screenshot ? "Replace" : "Upload"}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadScreenshot(e.target.files?.[0])} />
            </div>
            {trade.screenshot ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={trade.screenshot} alt={`${trade.symbol} chart`} className="w-full rounded-lg border border-[#24334b]" />
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#2b3a55] bg-[#0b1220] text-xs text-[#64748b] hover:border-sky-400/50 hover:text-sky-300"
              >
                <ImagePlus size={18} /> Attach a chart setup or broker fill
              </button>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#1e2a3f] pt-4">
            <span className="text-[10px] text-[#5c6b86]">Use ← / → arrows to review trades quickly</span>
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-300">Delete?</span>
                <button type="button" className="rounded-md bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-300" onClick={async () => { await onDelete(trade.id); onClose(); }}>
                  Yes
                </button>
                <button type="button" className="text-xs text-[#7c8ba6]" onClick={() => setConfirmDelete(false)}>No</button>
              </div>
            ) : (
              <button type="button" className="flex items-center gap-1 text-xs text-rose-400/80 hover:text-rose-300" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={13} /> Delete trade
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const btnIcon =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#24334b] bg-[#141e30] text-[#94a3b8] transition hover:border-[#365077] hover:text-white disabled:opacity-35";

function Metric({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="rounded-lg border border-[#1e2a3f] bg-[#101827] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[#64748b]">{label}</div>
      <div className={`tabular mt-0.5 text-sm font-semibold ${muted ? "text-[#64748b]" : "text-[#e8eef8]"}`}>{value}</div>
    </div>
  );
}
