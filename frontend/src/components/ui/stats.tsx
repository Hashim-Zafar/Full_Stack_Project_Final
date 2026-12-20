import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { label as humanize } from "../../utils/format";

export type StatTone = "lime" | "info" | "warn" | "success" | "danger" | "neutral";

/** KPI tile: tinted icon chip, label, big value and an optional hint. */
export function Stat({ label, value, hint, icon: Icon, variant, tone = "neutral" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: LucideIcon; variant?: "dark" | "lime"; tone?: StatTone }) {
  return (
    <div className={"stat" + (variant ? " " + variant : "")}>
      <div className="stat-top">
        {Icon && (
          <span className={"stat-icon tone-" + tone}>
            <Icon size={17} />
          </span>
        )}
        <span className="stat-label">{label}</span>
      </div>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

export function Bars({ rows, format = String, lime, humanizeLabels = true }: { rows: { label: string; value: number }[]; format?: (v: number) => string; lime?: boolean; humanizeLabels?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);
  if (!rows.some((r) => r.value > 0)) return <p className="muted small">No data yet.</p>;
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <div className="row spread">
            <span>{humanizeLabels ? humanize(r.label) : r.label}</span>
            <span className="row" style={{ gap: 8 }}>
              <b className="num">{format(r.value)}</b>
              {total > 0 && <span className="muted tiny num bar-share">{Math.round((r.value / total) * 100)}%</span>}
            </span>
          </div>
          <div className={"bar-track" + (lime ? " lime" : "")}>
            <div style={{ width: (100 * r.value) / max + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Vertical columns for monthly series. */
export function Columns({ rows, format = String }: { rows: { label: string; value: number; accent?: boolean }[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="muted small">No data yet.</p>;
  return (
    <div className="columns">
      {rows.map((r) => (
        <div className="col" key={r.label} title={`${r.label}: ${format(r.value)}`}>
          <small className="num">{format(r.value)}</small>
          <div className={"bar" + (r.accent ? " lime" : "")} style={{ height: `${Math.max(2, (r.value / max) * 100)}%` }} />
          <small>{r.label}</small>
        </div>
      ))}
    </div>
  );
}
