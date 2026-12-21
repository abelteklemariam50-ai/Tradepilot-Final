"use client";

import { useMemo, useState } from "react";
import { Building2, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { formatMoney, formatSignedMoney } from "@/lib/trade-math";
import type { Account, WorkspaceData } from "@/lib/types";
import { MiniSparkline } from "./charts";
import { btnGhost, btnPrimary, EmptyState, Field, inputClass, Modal, Panel, PnlText } from "./ui";

const COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#fb7185"];
const BROKERS = ["MetaTrader 5", "MetaTrader 4", "cTrader", "TradeLocker", "Tradovate", "Bybit", "Binance", "Interactive Brokers", "Manual"];

export function AccountsPage({
  data,
  onSave,
  onDelete,
}: {
  data: WorkspaceData;
  onSave: (payload: Record<string, unknown>, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [broker, setBroker] = useState("MetaTrader 5");
  const [currency, setCurrency] = useState("USD");
  const [initialBalance, setInitialBalance] = useState("10000");
  const [color, setColor] = useState(COLORS[0]);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => {
    const map = new Map<number, { pnl: number; count: number; wins: number; spark: number[] }>();
    for (const a of data.accounts) map.set(a.id, { pnl: 0, count: 0, wins: 0, spark: [] });
    const sorted = [...data.trades].sort((a, b) => +new Date(a.exitAt) - +new Date(b.exitAt));
    for (const t of sorted) {
      const s = map.get(t.accountId);
      if (!s) continue;
      s.pnl += t.pnl;
      s.count += 1;
      if (t.pnl > 0) s.wins += 1;
      s.spark.push(afterBalance(data.accounts.find((x) => x.id === t.accountId)?.initialBalance ?? 0, s.pnl));
    }
    return map;
  }, [data.accounts, data.trades]);

  const totalInitial = data.accounts.reduce((s, a) => s + a.initialBalance, 0);
  const totalPnl = data.trades.reduce((s, t) => s + t.pnl, 0);
  const totalTrades = data.trades.length;

  function openNew() {
    setEditing(null);
    setName("");
    setBroker("MetaTrader 5");
    setCurrency("USD");
    setInitialBalance("10000");
    setColor(COLORS[data.accounts.length % COLORS.length]);
    setModalOpen(true);
  }

  function openEdit(a: Account) {
    setEditing(a);
    setName(a.name);
    setBroker(a.broker);
    setCurrency(a.currency);
    setInitialBalance(String(a.initialBalance));
    setColor(a.color);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave(
        { name: name.trim(), broker, currency, initialBalance: Number(initialBalance) || 0, color },
        editing?.id,
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Trading Accounts</h1>
          <p className="mt-1 text-xs text-[#7c8ba6]">
            Organize portfolios by broker, currency, and starting balance.
          </p>
        </div>
        <button type="button" className={btnPrimary} onClick={openNew}><Plus size={15} /> Add account</button>
      </div>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <Wallet size={20} />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#64748b]">Combined portfolio equity</div>
              <div className="tabular text-2xl font-bold text-white">{formatMoney(totalInitial + totalPnl, "USD")}</div>
            </div>
          </div>
          <div className="flex gap-6 text-xs">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Starting balance</div>
              <div className="tabular mt-0.5 font-semibold text-[#cbd5e8]">{formatMoney(totalInitial)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Total net P&L</div>
              <div className="mt-0.5"><PnlText value={totalPnl} /></div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Closed trades</div>
              <div className="tabular mt-0.5 font-semibold text-[#cbd5e8]">{totalTrades}</div>
            </div>
          </div>
        </div>
      </Panel>

      {data.accounts.length ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.accounts.map((a) => {
            const s = stats.get(a.id);
            const pnl = s?.pnl ?? 0;
            return (
              <Panel key={a.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 rounded-xl border border-white/10" style={{ backgroundColor: `${a.color}22`, boxShadow: `inset 0 0 0 1px ${a.color}55` }}>
                      <span className="flex h-full w-full items-center justify-center" style={{ color: a.color }}>
                        <Building2 size={18} />
                      </span>
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{a.name}</h3>
                      <p className="mt-0.5 text-[11px] text-[#7c8ba6]">{a.broker} · {a.currency}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" className="rounded-lg p-1.5 text-[#7c8ba6] hover:bg-[#1b2740] hover:text-white" onClick={() => openEdit(a)} aria-label="Edit account">
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="rounded-lg p-1.5 text-[#7c8ba6] hover:bg-rose-500/10 hover:text-rose-300" onClick={() => setDeleteId(a.id)} aria-label="Delete account">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#64748b]">Current balance</div>
                    <div className="tabular mt-0.5 text-2xl font-bold text-white">
                      {formatMoney(a.initialBalance + pnl, a.currency)}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px]">
                      <PnlText value={pnl} currency={a.currency} />
                      <span className="text-[#5c6b86]">({formatSignedMoney(pnl, a.currency)} all time)</span>
                    </div>
                  </div>
                  <MiniSparkline values={s?.spark ?? []} positive={pnl >= 0} />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#1e2a3f] pt-3 text-center text-[11px]">
                  <div>
                    <div className="text-[10px] uppercase text-[#64748b]">Starting</div>
                    <div className="tabular mt-0.5 font-semibold text-[#cbd5e8]">{formatMoney(a.initialBalance, a.currency, true)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#64748b]">Trades</div>
                    <div className="tabular mt-0.5 font-semibold text-[#cbd5e8]">{s?.count ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#64748b]">Win rate</div>
                    <div className="tabular mt-0.5 font-semibold text-[#cbd5e8]">
                      {s?.count ? `${((s.wins / s.count) * 100).toFixed(0)}%` : "—"}
                    </div>
                  </div>
                </div>
                {deleteId === a.id ? (
                  <div className="mt-3 flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    <span>Delete account and all its trades?</span>
                    <div className="flex gap-2">
                      <button type="button" className="text-[#cbd5e8]" onClick={() => setDeleteId(null)}>Cancel</button>
                      <button type="button" className="font-semibold text-rose-300" onClick={async () => { await onDelete(a.id); setDeleteId(null); }}>Delete</button>
                    </div>
                  </div>
                ) : null}
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel><EmptyState icon={<Wallet size={20} />} title="No accounts yet" description="Add your first trading account to start logging trades." action={<button className={btnPrimary} onClick={openNew}>Add account</button>} /></Panel>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit account" : "Add trading account"}
        subtitle="Track balances and performance separately for each broker or challenge."
        width="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Account name">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Main FX Account" required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Broker / platform">
              <select className={inputClass} value={broker} onChange={(e) => setBroker(e.target.value)}>
                {BROKERS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
            <Field label="Currency">
              <select className={inputClass} value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Starting balance" hint="Used as the baseline for your equity curve and drawdown.">
            <input className={`${inputClass} tabular`} type="number" step="any" value={initialBalance} onChange={(e) => setInitialBalance(e.target.value)} required />
          </Field>
          <div>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">Account color</span>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-7 w-7 rounded-lg border-2 transition ${color === c ? "scale-110 border-white" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#1e2a3f] pt-4">
            <button type="button" className={btnGhost} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className={btnPrimary} disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create account"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function afterBalance(initial: number, pnl: number): number {
  return initial + pnl;
}
