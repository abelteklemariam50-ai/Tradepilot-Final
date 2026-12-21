"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { formatSignedMoney } from "@/lib/trade-math";

export const panelClass =
  "rounded-xl border border-[#1e2a3f] bg-[#101827] shadow-[0_10px_30px_rgba(0,0,0,0.18)]";
export const inputClass =
  "w-full rounded-lg border border-[#24334b] bg-[#0b1220] px-3 py-2 text-sm text-[#e8eef8] outline-none transition placeholder:text-[#5c6b86] focus:border-sky-400/70 focus:ring-2 focus:ring-sky-400/10";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-[#04101d] shadow-[0_6px_20px_rgba(56,189,248,0.22)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#24334b] bg-[#141e30] px-3 py-2 text-sm font-medium text-[#cbd5e8] transition hover:border-[#365077] hover:bg-[#1a2740] active:scale-[0.98] disabled:opacity-50";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20";

export function Panel({
  children,
  className = "",
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return <div className={`${panelClass} ${padded ? "p-5" : ""} ${className}`}>{children}</div>;
}

export function PanelHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon ? <span className="text-sky-400">{icon}</span> : null}
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-[#e8eef8]">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-[#7c8ba6]">{subtitle}</p> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PnlText({
  value,
  currency = "USD",
  signed = true,
  className = "",
  showZeroNeutral = true,
}: {
  value: number;
  currency?: string;
  signed?: boolean;
  className?: string;
  showZeroNeutral?: boolean;
}) {
  const color =
    value > 0
      ? "text-emerald-400"
      : value < 0
        ? "text-rose-400"
        : showZeroNeutral
          ? "text-[#8796b0]"
          : "text-emerald-400";
  return (
    <span className={`tabular font-semibold ${color} ${className}`}>
      {signed ? formatSignedMoney(value, currency) : formatSignedMoney(Math.abs(value), currency)}
    </span>
  );
}

export function RText({ value, className = "" }: { value: number | null; className?: string }) {
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-[#5c6b86]">—</span>;
  }
  const color = value > 0 ? "text-emerald-400" : value < 0 ? "text-rose-400" : "text-[#8796b0]";
  return (
    <span className={`tabular font-medium ${color} ${className}`}>
      {value > 0 ? "+" : ""}
      {value.toFixed(2)}R
    </span>
  );
}

export function Badge({
  children,
  color,
  className = "",
  dot = false,
}: {
  children: ReactNode;
  color?: string;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium leading-5 ${
        color
          ? "border"
          : "border border-[#26354e] bg-[#172237] text-[#a9b8d1]"
      } ${className}`}
      style={
        color
          ? {
              borderColor: `${color}40`,
              backgroundColor: `${color}18`,
              color,
            }
          : undefined
      }
    >
      {dot && color ? <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} /> : null}
      {children}
    </span>
  );
}

export function DirectionBadge({ direction }: { direction: string }) {
  const isLong = direction === "long";
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
        isLong
          ? "bg-emerald-500/12 text-emerald-400 ring-1 ring-emerald-500/25"
          : "bg-rose-500/12 text-rose-400 ring-1 ring-rose-500/25"
      }`}
    >
      {isLong ? "Long" : "Short"}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  width?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#03060d]/80 p-4 py-10 backdrop-blur-sm">
      <div className={`animate-fade-in w-full ${width} overflow-hidden rounded-2xl border border-[#263651] bg-[#0f1726] shadow-[0_30px_90px_rgba(0,0,0,0.65)]`}>
        <div className="flex items-start justify-between gap-4 border-b border-[#1e2a3f] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#e8eef8]">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-[#7c8ba6]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8796b0] transition hover:bg-[#1b2740] hover:text-white"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[calc(100vh-11rem)] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8796b0]">
        {label}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-[#5c6b86]">{hint}</span> : null}
    </label>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#24334b] bg-[#141e30] text-sky-400">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#e8eef8]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#7c8ba6]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "sm",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "xs";
}) {
  return (
    <div className="inline-flex rounded-lg border border-[#24334b] bg-[#0b1220] p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-md font-medium transition ${
            size === "xs" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
          } ${
            value === opt.value
              ? "bg-[#1d2c45] text-sky-300 shadow-sm"
              : "text-[#7c8ba6] hover:text-[#cbd5e8]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
