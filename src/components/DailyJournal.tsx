"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays, ChevronLeft, ChevronRight, ImagePlus, PenLine,
  Plus, Save, Sparkles, Trash2,
} from "lucide-react";
import { dateKey, formatSignedMoney } from "@/lib/trade-math";
import type { DailyNote, WorkspaceData } from "@/lib/types";
import {
  btnPrimary, DirectionBadge, EmptyState, inputClass, Panel,
  PanelHeader, PnlText, RText,
} from "./ui";

const MOODS = ["Focused", "Calm", "Confident", "Patient", "Anxious", "Frustrated", "Tilted", "Neutral"];

function shiftDate(date: string, delta: number): string {
  return dateKey(new Date(+new Date(`${date}T00:00:00Z`) + delta * 86400000));
}

export function DailyJournal({
  data,
  accountId,
  selectedDate,
  onDateChange,
  onSaveNote,
  onDeleteNote,
  onSelectTrade,
  onNewTrade,
}: {
  data: WorkspaceData;
  accountId: number | "all";
  selectedDate: string;
  onDateChange: (date: string) => void;
  onSaveNote: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteNote: (id: number) => Promise<void>;
  onSelectTrade: (id: number) => void;
  onNewTrade: () => void;
}) {
  const targetAccount =
    accountId === "all" ? data.accounts[0]?.id : accountId;
  const existing: DailyNote | undefined = data.dailyNotes.find(
    (n) => n.noteDate === selectedDate && n.accountId === targetAccount,
  );

  const [content, setContent] = useState(existing?.content ?? "");
  const [lessons, setLessons] = useState(existing?.lessons ?? "");
  const [mood, setMood] = useState(existing?.mood ?? "Focused");
  const [rating, setRating] = useState(existing?.mindsetRating ?? 3);
  const [screenshot, setScreenshot] = useState<string | null>(existing?.screenshot ?? null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const currency =
    targetAccount ? data.accounts.find((a) => a.id === targetAccount)?.currency ?? "USD" : "USD";
  const dayTrades = useMemo(
    () =>
      data.trades
        .filter((t) => (accountId === "all" || t.accountId === accountId) && dateKey(t.exitAt) === selectedDate)
        .sort((a, b) => +new Date(a.entryAt) - +new Date(b.entryAt)),
    [data.trades, accountId, selectedDate],
  );
  const dayPnl = dayTrades.reduce((s, t) => s + t.pnl, 0);
  const wins = dayTrades.filter((t) => t.pnl > 0).length;
  const losses = dayTrades.filter((t) => t.pnl < 0).length;
  const noteDays = useMemo(
    () =>
      [...new Set(data.dailyNotes.filter((n) => accountId === "all" || n.accountId === accountId).map((n) => n.noteDate))]
        .sort()
        .reverse()
        .slice(0, 30),
    [data.dailyNotes, accountId],
  );

  function queueSave(next: {
    content?: string;
    lessons?: string;
    mood?: string;
    rating?: number;
    screenshot?: string | null;
  }) {
    if (!targetAccount) return;
    const payload = {
      accountId: targetAccount,
      noteDate: selectedDate,
      content: next.content ?? content,
      lessons: next.lessons ?? lessons,
      mood: next.mood ?? mood,
      mindsetRating: next.rating ?? rating,
      screenshot: next.screenshot !== undefined ? next.screenshot : screenshot,
    };
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("saving");
    timerRef.current = setTimeout(async () => {
      await onSaveNote(payload);
      setStatus("saved");
    }, 650);
  }

  async function handleUpload(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setScreenshot(dataUrl);
      queueSave({ screenshot: dataUrl });
    };
    reader.readAsDataURL(file);
  }

  const dailyTemplates = data.templates.filter((t) => t.category === "daily");
  const formattedDate = new Date(`${selectedDate}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Daily Journal</h1>
          <p className="mt-1 text-xs text-[#7c8ba6]">
            Reflect on your session, record your mindset, and keep the context behind every trading day.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#24334b] bg-[#141e30] text-[#94a3b8] hover:text-white" onClick={() => onDateChange(shiftDate(selectedDate, -1))} aria-label="Previous day">
            <ChevronLeft size={16} />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            className={`${inputClass} w-auto`}
          />
          <button type="button" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#24334b] bg-[#141e30] text-[#94a3b8] hover:text-white" onClick={() => onDateChange(shiftDate(selectedDate, 1))} aria-label="Next day">
            <ChevronRight size={16} />
          </button>
          <button type="button" className="rounded-lg border border-[#24334b] bg-[#141e30] px-3 py-2 text-xs text-[#94a3b8] hover:text-white" onClick={() => onDateChange(dateKey(new Date()))}>
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
        <Panel>
          <PanelHeader title="Journaled days" subtitle="Click a date to revisit" icon={<CalendarDays size={15} />} />
          {noteDays.length ? (
            <div className="flex flex-wrap gap-1.5">
              {noteDays.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => onDateChange(d)}
                  className={`rounded-md border px-2 py-1 text-[11px] tabular transition ${
                    d === selectedDate
                      ? "border-sky-400/60 bg-sky-400/15 text-sky-300"
                      : "border-[#24334b] bg-[#0b1220] text-[#8796b0] hover:text-white"
                  }`}
                >
                  {d.slice(5)}
                </button>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-[#5c6b86]">No daily notes yet</p>
          )}
        </Panel>

        <Panel className="xl:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">{formattedDate}</div>
              <div className="mt-0.5 text-xs text-[#7c8ba6]">
                {dayTrades.length ? `${dayTrades.length} closed trade${dayTrades.length > 1 ? "s" : ""} · ${wins}W / ${losses}L` : "No closed trades on this date"}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Day P&L</div>
                <PnlText value={dayPnl} currency={currency} className="text-xl" />
              </div>
              <button type="button" className={btnPrimary} onClick={onNewTrade}><Plus size={14} /> Log trade</button>
            </div>
          </div>

          {dayTrades.length ? (
            <div className="overflow-x-auto rounded-lg border border-[#1e2a3f]">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-[#0c1321] text-[10px] uppercase tracking-wider text-[#64748b]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Time</th>
                    <th className="px-3 py-2 font-medium">Symbol</th>
                    <th className="px-3 py-2 font-medium">Side</th>
                    <th className="px-3 py-2 text-right font-medium">Entry → Exit</th>
                    <th className="px-3 py-2 text-right font-medium">P&L</th>
                    <th className="px-3 py-2 text-right font-medium">R</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182336]">
                  {dayTrades.map((t) => (
                    <tr key={t.id} onClick={() => onSelectTrade(t.id)} className="cursor-pointer hover:bg-[#162238]">
                      <td className="tabular px-3 py-2 text-[#94a3b8]">
                        {new Date(t.entryAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" })}
                      </td>
                      <td className="px-3 py-2 font-semibold text-white">{t.symbol}</td>
                      <td className="px-3 py-2"><DirectionBadge direction={t.direction} /></td>
                      <td className="tabular px-3 py-2 text-right text-[#94a3b8]">{t.entryPrice} → {t.exitPrice}</td>
                      <td className="px-3 py-2 text-right"><PnlText value={t.pnl} currency={currency} /></td>
                      <td className="px-3 py-2 text-right"><RText value={t.rMultiple} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#24334b] bg-[#0b1220] px-4 py-5 text-center text-xs text-[#64748b]">
              No trades closed on this day — perfect for a no-trade day reflection or weekly review.
            </div>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <PanelHeader
              title="Session reflection"
              subtitle="Auto-saves as you write"
              icon={<PenLine size={16} />}
            />
            <div className="mb-4 flex items-center gap-2">
              {status === "saving" ? <span className="text-[11px] text-[#64748b]">Saving...</span> : null}
              {status === "saved" ? <span className="flex items-center gap-1 text-[11px] text-emerald-400"><Save size={12} /> Saved</span> : null}
              {dailyTemplates.length ? (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const tpl = dailyTemplates.find((t) => String(t.id) === e.target.value);
                    if (tpl) {
                      const next = content ? `${content}\n\n${tpl.content}` : tpl.content;
                      setContent(next);
                      queueSave({ content: next });
                    }
                    e.target.value = "";
                  }}
                  className="rounded-lg border border-[#24334b] bg-[#0b1220] px-2.5 py-1.5 text-xs text-[#94a3b8] outline-none"
                >
                  <option value="">+ Insert template</option>
                  {dailyTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              ) : null}
              {existing ? (
                <button type="button" onClick={async () => {
                  await onDeleteNote(existing.id);
                  setContent(""); setLessons(""); setMood("Focused"); setRating(3); setScreenshot(null);
                }} className="rounded-lg p-1.5 text-[#64748b] hover:bg-rose-500/10 hover:text-rose-300" title="Delete daily note">
                  <Trash2 size={14} />
                </button>
              ) : null}
            </div>
          </div>

          <textarea
            value={content}
            onChange={(e) => { setContent(e.target.value); queueSave({ content: e.target.value }); }}
            placeholder="What was the market doing? Did you follow your plan? How did you handle wins, losses, and downtime?"
            className="min-h-[240px] w-full rounded-lg border border-[#24334b] bg-[#0b1220] p-4 text-sm leading-relaxed text-[#e8eef8] outline-none placeholder:text-[#5c6b86] focus:border-sky-400/70"
          />

          <div className="mt-4">
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">
              Key lesson / rule for next session
            </span>
            <input
              value={lessons}
              onChange={(e) => { setLessons(e.target.value); queueSave({ lessons: e.target.value }); }}
              placeholder="e.g. Wait for candle close before entering London breakouts"
              className={inputClass}
            />
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">Daily chart / screenshot</span>
              <button type="button" className="flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={13} /> {screenshot ? "Replace" : "Upload"}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
            </div>
            {screenshot ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={screenshot} alt="Daily journal attachment" className="max-h-56 w-full rounded-lg border border-[#24334b] object-cover" />
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()} className="flex h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#2b3a55] bg-[#0b1220] text-[11px] text-[#64748b] hover:border-sky-400/50 hover:text-sky-300">
                <ImagePlus size={16} /> Attach end-of-day chart or summary
              </button>
            )}
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <PanelHeader title="Mindset check-in" subtitle="Track the psychology behind the results" icon={<Sparkles size={15} />} />
            <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">Dominant mood</span>
            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMood(m); queueSave({ mood: m }); }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                    mood === m
                      ? "border-sky-400/60 bg-sky-400/15 text-sky-300"
                      : "border-[#24334b] bg-[#0b1220] text-[#7c8ba6] hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="mt-5">
              <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">Discipline rating</span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => { setRating(n); queueSave({ rating: n }); }}
                    className={`h-9 flex-1 rounded-lg border text-sm font-semibold transition ${
                      rating === n
                        ? "border-amber-400/60 bg-amber-400/15 text-amber-300"
                        : n < rating
                          ? "border-amber-500/25 bg-amber-500/[0.06] text-amber-400/70"
                          : "border-[#24334b] bg-[#0b1220] text-[#5c6b86]"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-[#64748b]">
                {rating >= 4 ? "Strong execution and emotional control today." : rating === 3 ? "Solid session with room for tighter discipline." : "Review what pulled you off plan before the next session."}
              </p>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Session checklist" subtitle="Quick reflection prompts" icon={<CalendarDays size={15} />} />
            <ul className="space-y-2 text-xs text-[#8fa0bc]">
              <li>• Did I wait for confirmation instead of forcing entries?</li>
              <li>• Was every trade sized within my risk limit?</li>
              <li>• Did I respect my stop and let winners run?</li>
              <li>• Did I stop trading when my plan was done?</li>
              <li>• What is one repeatable decision from today?</li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
