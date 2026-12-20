import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { label as humanize } from "../../utils/format";

export function Stat({ label, value, hint, icon: Icon, variant }: { label: string; value: ReactNode; hint?: ReactNode; icon?: LucideIcon; variant?: "dark" | "lime" }) {
  return (
    <div className={"stat" + (variant ? " " + variant : "")}>
      <span className="stat-label">
        {Icon && <Icon size={16} />} {label}
      </span>
      <span className="stat-value">{value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

export function Bars({ rows, format = String, lime, humanizeLabels = true }: { rows: { label: string; value: number }[]; format?: (v: number) => string; lime?: boolean; humanizeLabels?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.some((r) => r.value > 0)) return <p className="muted small">No data yet.</p>;
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <div className="row spread">
            <span>{humanizeLabels ? humanize(r.label) : r.label}</span>
            <b className="num">{format(r.value)}</b>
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
