"use client";

import { useMemo, useState } from "react";
import { Download, FileText, Plus, Tags, Trash2, Upload } from "lucide-react";
import type { TagGroup, WorkspaceData } from "@/lib/types";
import {
  Badge, btnGhost, btnPrimary, Field, inputClass, Modal, Panel,
  PanelHeader, Segmented,
} from "./ui";

const GROUPS: { value: TagGroup; label: string }[] = [
  { value: "strategy", label: "Strategy" },
  { value: "mistake", label: "Mistake" },
  { value: "execution", label: "Execution" },
  { value: "psychology", label: "Psychology" },
];
const COLORS = ["#38bdf8", "#818cf8", "#2dd4bf", "#34d399", "#fbbf24", "#f472b6", "#fb7185", "#f97316", "#a78bfa", "#94a3b8"];

export function SettingsPage({
  data,
  onSaveTag,
  onDeleteTag,
  onSaveTemplate,
  onDeleteTemplate,
  onImport,
}: {
  data: WorkspaceData;
  onSaveTag: (payload: Record<string, unknown>, id?: number) => Promise<void>;
  onDeleteTag: (id: number) => Promise<void>;
  onSaveTemplate: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteTemplate: (id: number) => Promise<void>;
  onImport: (csv: string) => Promise<{ imported: number; errors: string[] }>;
}) {
  const [tab, setTab] = useState<"tags" | "templates" | "data">("tags");
  const [tagModal, setTagModal] = useState(false);
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [tagName, setTagName] = useState("");
  const [tagGroup, setTagGroup] = useState<TagGroup>("strategy");
  const [tagColor, setTagColor] = useState(COLORS[0]);
  const [tplModal, setTplModal] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState<"daily" | "trade">("daily");
  const [tplContent, setTplContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importResult, setImportResult] = useState<{ imported: number; errors: string[] } | null>(null);

  const tagUsage = useMemo(() => {
    const map = new Map<number, number>();
    for (const t of data.trades) {
      for (const id of t.tagIds) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [data.trades]);

  function openTag(id?: number) {
    const tag = id ? data.tags.find((t) => t.id === id) : null;
    setEditingTagId(id ?? null);
    setTagName(tag?.name ?? "");
    setTagGroup(tag?.group ?? "strategy");
    setTagColor(tag?.color ?? COLORS[data.tags.length % COLORS.length]);
    setTagModal(true);
  }

  async function submitTag(e: React.FormEvent) {
    e.preventDefault();
    if (!tagName.trim()) return;
    setSaving(true);
    try {
      await onSaveTag({ name: tagName.trim(), group: tagGroup, color: tagColor }, editingTagId ?? undefined);
      setTagModal(false);
    } finally {
      setSaving(false);
    }
  }

  async function submitTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplName.trim() || !tplContent.trim()) return;
    setSaving(true);
    try {
      await onSaveTemplate({ name: tplName.trim(), category: tplCategory, content: tplContent.trim() });
      setTplModal(false);
      setTplName("");
      setTplContent("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Workspace Settings</h1>
          <p className="mt-1 text-xs text-[#7c8ba6]">
            Customize your tags and reusable note templates, or move trades via CSV.
          </p>
        </div>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[{ value: "tags", label: "Tags" }, { value: "templates", label: "Templates" }, { value: "data", label: "Data" }]}
        />
      </div>

      {tab === "tags" ? (
        <Panel>
          <PanelHeader
            title="Custom tags & labels"
            subtitle="Tag setups, mistakes, execution quality, and psychology to uncover patterns in your reports"
            action={<button type="button" className={btnPrimary} onClick={() => openTag()}><Plus size={14} /> New tag</button>}
            icon={<Tags size={16} />}
          />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {GROUPS.map((g) => {
              const groupTags = data.tags.filter((t) => t.group === g.value);
              return (
                <div key={g.value} className="rounded-xl border border-[#1c2940] bg-[#0c1321] p-4">
                  <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#8796b0]">{g.label}</div>
                  {groupTags.length ? (
                    <div className="space-y-2">
                      {groupTags.map((tag) => (
                        <div key={tag.id} className="flex items-center justify-between rounded-lg border border-[#1e2a3f] bg-[#101827] px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: tag.color }} />
                            <Badge color={tag.color}>{tag.name}</Badge>
                            <span className="text-[10px] text-[#5c6b86]">{tagUsage.get(tag.id) ?? 0} trades</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => openTag(tag.id)} className="rounded px-2 py-0.5 text-[11px] text-[#7c8ba6] hover:text-white">Edit</button>
                            <button type="button" onClick={() => onDeleteTag(tag.id)} className="rounded p-1 text-[#64748b] hover:bg-rose-500/10 hover:text-rose-300" aria-label="Delete tag">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-3 text-xs text-[#5c6b86]">No tags in this group</p>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>
      ) : null}

      {tab === "templates" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            {data.templates.map((tpl) => (
              <Panel key={tpl.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileText size={15} className="text-sky-400" />
                      <h3 className="text-sm font-semibold text-white">{tpl.name}</h3>
                      <Badge>{tpl.category === "daily" ? "Daily" : "Trade"}</Badge>
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#94a3b8]">
                      {tpl.content}
                    </pre>
                  </div>
                  <button type="button" onClick={() => onDeleteTemplate(tpl.id)} className="rounded-lg p-1.5 text-[#64748b] hover:bg-rose-500/10 hover:text-rose-300" aria-label="Delete template">
                    <Trash2 size={14} />
                  </button>
                </div>
              </Panel>
            ))}
            {!data.templates.length ? <Panel><p className="py-8 text-center text-xs text-[#5c6b86]">No templates yet. Create one to speed up your journaling.</p></Panel> : null}
          </div>
          <Panel className="h-fit">
            <PanelHeader title="Create template" subtitle="Reusable prompts for daily or trade notes" />
            <form onSubmit={submitTemplate} className="space-y-3">
              <Field label="Template name">
                <input className={inputClass} value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="e.g. Pre-session checklist" required />
              </Field>
              <Field label="Used for">
                <Segmented
                  value={tplCategory}
                  onChange={setTplCategory}
                  options={[{ value: "daily", label: "Daily note" }, { value: "trade", label: "Trade note" }]}
                />
              </Field>
              <Field label="Template content">
                <textarea className={`${inputClass} min-h-[200px] font-mono text-xs`} value={tplContent} onChange={(e) => setTplContent(e.target.value)} placeholder="## Market context&#10;- Bias:&#10;- Key levels:" required />
              </Field>
              <button type="submit" className={`${btnPrimary} w-full`} disabled={saving}>{saving ? "Saving..." : "Create template"}</button>
            </form>
          </Panel>
        </div>
      ) : null}

      {tab === "data" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Panel>
            <PanelHeader title="Export trades" subtitle="Download your complete trade log as CSV" icon={<Download size={16} />} />
            <p className="text-xs leading-relaxed text-[#8fa0bc]">
              Includes symbol, direction, prices, lot size, timestamps, commission, swap, net P&L, R-multiple, rating, and notes.
            </p>
            <a href="/api/export" className={`${btnPrimary} mt-4`}><Download size={15} /> Download CSV</a>
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#1e2a3f] pt-4 text-center text-xs">
              <div><div className="tabular text-lg font-bold text-white">{data.trades.length}</div><div className="text-[10px] uppercase text-[#64748b]">Trades</div></div>
              <div><div className="tabular text-lg font-bold text-white">{data.dailyNotes.length}</div><div className="text-[10px] uppercase text-[#64748b]">Daily notes</div></div>
              <div><div className="tabular text-lg font-bold text-white">{data.accounts.length}</div><div className="text-[10px] uppercase text-[#64748b]">Accounts</div></div>
            </div>
          </Panel>
          <Panel>
            <PanelHeader title="Import trades" subtitle="Bring in trades from a broker CSV export" icon={<Upload size={16} />} />
            <p className="mb-3 text-xs leading-relaxed text-[#8fa0bc]">
              Paste CSV text below or upload a file. Recognized columns include Symbol, Direction, Entry Price, Exit Price, Entry Time, Exit Time, Lot Size, Stop Loss, Take Profit, Commission, Swap, Notes.
            </p>
            <textarea
              className={`${inputClass} min-h-[150px] font-mono text-[11px]`}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={"Symbol,Direction,Entry Price,Exit Price,Entry Time,Exit Time,Lot Size\nXAUUSD,long,2380.5,2386.2,2026-04-02 08:30,2026-04-02 09:15,0.1"}
            />
            {importResult ? (
              <div className="mt-2 text-xs text-emerald-400">Imported {importResult.imported} trades{importResult.errors.length ? ` · ${importResult.errors.length} rows skipped` : ""}</div>
            ) : null}
            <button
              type="button"
              className={`${btnPrimary} mt-3`}
              disabled={!csvText.trim()}
              onClick={async () => {
                setImportResult(await onImport(csvText));
                setCsvText("");
              }}
            >
              <Upload size={14} /> Import CSV
            </button>
          </Panel>
        </div>
      ) : null}

      <Modal open={tagModal} onClose={() => setTagModal(false)} title={editingTagId ? "Edit tag" : "Create tag"} width="max-w-md">
        <form onSubmit={submitTag} className="space-y-4">
          <Field label="Tag name">
            <input className={inputClass} value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder="e.g. London Breakout" required />
          </Field>
          <Field label="Group">
            <select className={inputClass} value={tagGroup} onChange={(e) => setTagGroup(e.target.value as TagGroup)}>
              {GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </Field>
          <div>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">Color</span>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setTagColor(c)}
                  className={`h-7 w-7 rounded-lg border-2 transition ${tagColor === c ? "scale-110 border-white" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#1e2a3f] pt-4">
            <button type="button" className={btnGhost} onClick={() => setTagModal(false)}>Cancel</button>
            <button type="submit" className={btnPrimary} disabled={saving}>{saving ? "Saving..." : "Save tag"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
