import React from "react";
import { Loader2, Search } from "lucide-react";

/** Page title row: heading, one line of context, actions on the right. */
export function AdminTitle({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">{title}</h1>
        {sub && <p className="mt-1 text-sm text-slate-600">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function SearchField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:max-w-md">
      <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="field pl-10" />
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

/** One filter row for every section: underline tabs that scroll sideways. */
export function FilterTabs({ tabs, value, onChange }: { tabs: { id: string; label: React.ReactNode }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex min-w-0 gap-5 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={value === t.id}
          onClick={() => onChange(t.id)}
          className={`min-h-11 shrink-0 whitespace-nowrap border-b-[3px] text-sm font-semibold transition-colors ${
            value === t.id ? "border-primary text-primary" : "border-transparent text-slate-600 hover:text-navy-900"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

const TONES: [RegExp, string][] = [
  [/CANCEL|FAIL|REJECT|CRITICAL|OUT OF|DECLIN/, "red"],
  [/TO VERIFY|PENDING|AWAIT|LOW|REQUEST|UNPAID|HOLD/, "amber"],
  [/INACTIVE|CLOSED|HIDDEN|DRAFT/, "slate"],
  [/SUCCESS|PAID|DELIVERED|COMPLETED|APPROVED|ACTIVE|VERIFIED|OPTIMAL|REFUNDED/, "green"],
];

/** The one way a status is shown anywhere in admin. */
export function StatusChip({ status, tone, children }: { status?: string; tone?: "green" | "amber" | "red" | "blue" | "slate"; children?: React.ReactNode }) {
  const text = (status || "").replace(/_/g, " ");
  const t = tone || TONES.find(([re]) => re.test(text.toUpperCase()))?.[1] || "blue";
  return <span className={`adm-chip adm-chip-${t}`}>{children ?? text}</span>;
}

export function Loading({ text }: { text?: string }) {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-slate-600" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      <span>{text || "Loading..."}</span>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <p className="text-base font-bold text-navy-900">{title}</p>
      {children && <div className="text-sm text-slate-600">{children}</div>}
    </div>
  );
}
