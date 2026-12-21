"use client";

import { useMemo, useRef, useState } from "react";
import { Calculator, ImagePlus, Star, Trash2 } from "lucide-react";
import { calculatePnl, calculateRMultiple, formatPrice, formatSignedMoney } from "@/lib/trade-math";
import type { Account, JournalTemplate, Tag, TagGroup, Trade, TradeDirection } from "@/lib/types";
import { Badge, btnDanger, btnGhost, btnPrimary, Field, inputClass, Modal } from "./ui";

const GROUP_ORDER: TagGroup[] = ["strategy", "mistake", "execution", "psychology"];
const GROUP_LABELS: Record<TagGroup, string> = {
  strategy: "Strategy",
  mistake: "Mistake",
  execution: "Execution",
  psychology: "Psychology",
};

const MODAL_OPENED_AT = Date.now();

function toUtcInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date(MODAL_OPENED_AT);
  return Number.isNaN(+d) ? new Date(MODAL_OPENED_AT).toISOString().slice(0, 16) : d.toISOString().slice(0, 16);
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

export function TradeModal({
  open,
  trade,
  accounts,
  tags,
  templates,
  defaultAccountId,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  trade?: Trade | null;
  accounts: Account[];
  tags: Tag[];
  templates: JournalTemplate[];
  defaultAccountId: number | "all";
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, id?: number) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
}) {
  const [symbol, setSymbol] = useState(trade?.symbol ?? "EURUSD");
  const [direction, setDirection] = useState<TradeDirection>(trade?.direction ?? "long");
  const [accountId, setAccountId] = useState<number>(
    trade?.accountId ?? (defaultAccountId !== "all" ? defaultAccountId : accounts[0]?.id ?? 0),
  );
  const [entryPrice, setEntryPrice] = useState(String(trade?.entryPrice ?? "1.08420"));
  const [exitPrice, setExitPrice] = useState(String(trade?.exitPrice ?? "1.08660"));
  const [stopLoss, setStopLoss] = useState(trade?.stopLoss ? String(trade.stopLoss) : "1.08280");
  const [takeProfit, setTakeProfit] = useState(trade?.takeProfit ? String(trade.takeProfit) : "1.08700");
  const [lotSize, setLotSize] = useState(String(trade?.lotSize ?? 0.15));
  const [entryAt, setEntryAt] = useState(
    toUtcInput(trade?.entryAt ?? new Date(MODAL_OPENED_AT - 35 * 60000).toISOString()),
  );
  const [exitAt, setExitAt] = useState(toUtcInput(trade?.exitAt));
  const [commission, setCommission] = useState(String(trade?.commission ?? 1.2));
  const [swap, setSwap] = useState(String(trade?.swap ?? 0));
  const [notes, setNotes] = useState(trade?.notes ?? "");
  const [rating, setRating] = useState<number | null>(trade?.rating ?? null);
  const [tagIds, setTagIds] = useState<number[]>(trade?.tagIds ?? []);
  const [screenshot, setScreenshot] = useState<string | null>(trade?.screenshot ?? null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Form state is initialized once per mounted modal instance (keyed by trade id in the parent).

  const preview = useMemo(() => {
    const e = Number(entryPrice);
    const x = Number(exitPrice);
    const l = Number(lotSize);
    if (!Number.isFinite(e) || !Number.isFinite(x) || !Number.isFinite(l) || e <= 0 || x <= 0) {
      return { pnl: 0, r: null as number | null };
    }
    const s = symbol.trim().toUpperCase() || "EURUSD";
    const pnl = calculatePnl({
      entryPrice: e,
      exitPrice: x,
      lotSize: l,
      direction,
      symbol: s,
      commission: Number(commission) || 0,
      swap: Number(swap) || 0,
    });
    const r = calculateRMultiple({
      entryPrice: e,
      exitPrice: x,
      stopLoss: stopLoss ? Number(stopLoss) : null,
      lotSize: l,
      direction,
      symbol: s,
      pnl,
    });
    return { pnl, r };
  }, [symbol, direction, entryPrice, exitPrice, stopLoss, lotSize, commission, swap]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!symbol.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          accountId,
          symbol: symbol.trim().toUpperCase(),
          direction,
          entryPrice: Number(entryPrice),
          exitPrice: Number(exitPrice),
          stopLoss: stopLoss ? Number(stopLoss) : null,
          takeProfit: takeProfit ? Number(takeProfit) : null,
          lotSize: Number(lotSize),
          entryAt: new Date(`${entryAt}:00Z`).toISOString(),
          exitAt: new Date(`${exitAt}:00Z`).toISOString(),
          commission: Number(commission) || 0,
          swap: Number(swap) || 0,
          notes,
          rating,
          tagIds,
          screenshot,
        },
        trade?.id,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const data = await readImage(file);
    setScreenshot(data);
  }

  const tradeTemplates = templates.filter((t) => t.category === "trade");
  const riskReward =
    preview.r !== null && preview.pnl !== 0
      ? Math.abs(preview.r)
      : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={trade ? `Edit trade #${trade.id}` : "Log a new trade"}
      subtitle="All times are UTC. P&L and R-multiple are calculated automatically from your execution."
      width="max-w-4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Account">
            <select className={inputClass} value={accountId} onChange={(e) => setAccountId(Number(e.target.value))}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Symbol">
            <input
              className={`${inputClass} uppercase`}
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="EURUSD, XAUUSD, NAS100"
              required
            />
          </Field>
          <Field label="Direction">
            <div className="grid grid-cols-2 gap-2">
              {(["long", "short"] as const).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDirection(d)}
                  className={`rounded-lg border py-2 text-xs font-bold uppercase tracking-wider transition ${
                    direction === d
                      ? d === "long"
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-400"
                        : "border-rose-500/50 bg-rose-500/15 text-rose-400"
                      : "border-[#24334b] bg-[#0b1220] text-[#7c8ba6] hover:text-[#cbd5e8]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <Field label="Entry price">
            <input className={`${inputClass} tabular`} type="number" step="any" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} required />
          </Field>
          <Field label="Exit price">
            <input className={`${inputClass} tabular`} type="number" step="any" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} required />
          </Field>
          <Field label="Stop loss">
            <input className={`${inputClass} tabular`} type="number" step="any" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} placeholder="Optional" />
          </Field>
          <Field label="Take profit">
            <input className={`${inputClass} tabular`} type="number" step="any" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} placeholder="Optional" />
          </Field>
          <Field label="Lot / size">
            <input className={`${inputClass} tabular`} type="number" step="any" min="0.0001" value={lotSize} onChange={(e) => setLotSize(e.target.value)} required />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Field label="Entry time (UTC)">
            <input className={`${inputClass} tabular`} type="datetime-local" value={entryAt} onChange={(e) => setEntryAt(e.target.value)} required />
          </Field>
          <Field label="Exit time (UTC)">
            <input className={`${inputClass} tabular`} type="datetime-local" value={exitAt} onChange={(e) => setExitAt(e.target.value)} required />
          </Field>
          <Field label="Commission">
            <input className={`${inputClass} tabular`} type="number" step="any" value={commission} onChange={(e) => setCommission(e.target.value)} />
          </Field>
          <Field label="Swap / financing">
            <input className={`${inputClass} tabular`} type="number" step="any" value={swap} onChange={(e) => setSwap(e.target.value)} />
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#24334b] bg-[#0b1220] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#8796b0]">
            <Calculator size={15} className="text-sky-400" /> Live result
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#64748b]">Net P&L</span>
              <span className={`tabular text-lg font-bold ${preview.pnl > 0 ? "text-emerald-400" : preview.pnl < 0 ? "text-rose-400" : "text-[#8796b0]"}`}>
                {formatSignedMoney(preview.pnl)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#64748b]">R-Multiple</span>
              <span className={`tabular text-lg font-bold ${preview.r === null ? "text-[#64748b]" : preview.r > 0 ? "text-emerald-400" : preview.r < 0 ? "text-rose-400" : "text-[#8796b0]"}`}>
                {preview.r === null ? "—" : `${preview.r > 0 ? "+" : ""}${preview.r.toFixed(2)}R`}
              </span>
            </div>
            {stopLoss ? (
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#64748b]">Risk</span>
                <span className="tabular text-sm font-semibold text-[#cbd5e8]">
                  {formatPrice(Math.abs(Number(entryPrice) - Number(stopLoss)))} / unit
                </span>
              </div>
            ) : null}
            {riskReward !== null ? (
              <Badge color={preview.r && preview.r > 0 ? "#10b981" : "#f43f5e"}>
                {riskReward.toFixed(2)}R {preview.r && preview.r > 0 ? "gain" : "loss"}
              </Badge>
            ) : null}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">
            Tags
          </span>
          <div className="space-y-2.5">
            {GROUP_ORDER.map((group) => {
              const groupTags = tags.filter((t) => t.group === group);
              if (!groupTags.length) return null;
              return (
                <div key={group} className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 w-20 text-[10px] uppercase tracking-wider text-[#64748b]">
                    {GROUP_LABELS[group]}
                  </span>
                  {groupTags.map((tag) => {
                    const active = tagIds.includes(tag.id);
                    return (
                      <button
                        type="button"
                        key={tag.id}
                        onClick={() =>
                          setTagIds((prev) => (active ? prev.filter((id) => id !== tag.id) : [...prev, tag.id]))
                        }
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                          active ? "shadow-sm" : "opacity-60 hover:opacity-100"
                        }`}
                        style={
                          active
                            ? { borderColor: `${tag.color}80`, backgroundColor: `${tag.color}26`, color: tag.color }
                            : { borderColor: "#24334b", backgroundColor: "#0b1220", color: "#94a3b8" }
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">
                Trade notes
              </span>
              {tradeTemplates.length ? (
                <select
                  className="rounded-md border border-[#24334b] bg-[#0b1220] px-2 py-1 text-[11px] text-[#94a3b8] outline-none"
                  defaultValue=""
                  onChange={(e) => {
                    const tpl = tradeTemplates.find((t) => String(t.id) === e.target.value);
                    if (tpl) setNotes((prev) => (prev ? `${prev}\n\n${tpl.content}` : tpl.content));
                    e.target.value = "";
                  }}
                >
                  <option value="">+ Insert template</option>
                  {tradeTemplates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              ) : null}
            </div>
            <textarea
              className={`${inputClass} min-h-[120px] leading-relaxed`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Thesis, entry trigger, what went well, what to fix..."
            />
          </div>
          <div className="space-y-4">
            <div>
              <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">
                Execution rating
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setRating(rating === n ? null : n)}
                    className="rounded-md p-1 transition hover:scale-110"
                    aria-label={`Rate ${n}`}
                  >
                    <Star
                      size={20}
                      className={rating !== null && n <= rating ? "fill-amber-400 text-amber-400" : "text-[#3d4d69]"}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">
                Chart screenshot
              </span>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
              {screenshot ? (
                <div className="relative overflow-hidden rounded-lg border border-[#24334b]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={screenshot} alt="Trade chart" className="h-24 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setScreenshot(null)}
                    className="absolute right-1.5 top-1.5 rounded-md bg-[#0b1220]/90 p-1 text-rose-300 hover:bg-rose-500/20"
                    aria-label="Remove screenshot"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-24 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#2b3a55] bg-[#0b1220] text-xs text-[#7c8ba6] transition hover:border-sky-400/60 hover:text-sky-300"
                >
                  <ImagePlus size={18} />
                  Upload chart
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1e2a3f] pt-4">
          <div>
            {trade && onDelete ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Delete this trade?</span>
                  <button
                    type="button"
                    className={btnDanger}
                    onClick={async () => {
                      await onDelete(trade.id);
                      onClose();
                    }}
                  >
                    Confirm
                  </button>
                </div>
              ) : (
                <button type="button" className={btnDanger} onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={14} /> Delete
                </button>
              )
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
            <button type="submit" className={btnPrimary} disabled={saving}>
              {saving ? "Saving..." : trade ? "Save changes" : "Log trade"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
