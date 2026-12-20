import { Plus, Trash2 } from "lucide-react";
import type { WorkingSlot } from "../../types";
import { DAYS } from "../../constants/schedule";
import { hhmm } from "../../utils/time";

/**
 * Weekly hours editor (Pakistan time). Each day can be closed or have one or
 * more slots. Values are "HH:mm" strings as the API expects.
 */
export function HoursEditor({ value, onChange, disabled }: { value: WorkingSlot[]; onChange: (v: WorkingSlot[]) => void; disabled?: boolean }) {
  const slots = value.map((s) => ({ ...s, startTime: hhmm(s.startTime), endTime: hhmm(s.endTime) }));
  const forDay = (d: number) => slots.map((s, i) => ({ s, i })).filter((x) => x.s.dayOfWeek === d);
  const set = (i: number, patch: Partial<WorkingSlot>) => onChange(slots.map((s, n) => (n === i ? { ...s, ...patch } : s)));
  const remove = (i: number) => onChange(slots.filter((_, n) => n !== i));
  const add = (d: number) => {
    const last = forDay(d).at(-1)?.s;
    onChange([...slots, last ? { dayOfWeek: d, startTime: last.endTime < "22:00" ? last.endTime : "18:00", endTime: "23:00" } : { dayOfWeek: d, startTime: "09:00", endTime: "17:00" }]);
  };
  const copyToAll = (d: number) => {
    const template = forDay(d).map((x) => x.s);
    onChange(DAYS.flatMap((day) => template.map((t) => ({ ...t, dayOfWeek: day.value }))));
  };

  return (
    <div className="hours-editor">
      {DAYS.map((day) => {
        const rows = forDay(day.value);
        return (
          <div className="hours-day" key={day.value}>
            <div className="hours-name">
              <strong>{day.short}</strong>
              <span className="muted tiny">{rows.length ? "Open" : "Closed"}</span>
            </div>
            <div className="hours-slots">
              {rows.length === 0 && <span className="muted small">Not working</span>}
              {rows.map(({ s, i }) => (
                <div className="hours-slot" key={i}>
                  <input type="time" aria-label={`${day.long} start`} value={s.startTime} disabled={disabled} onChange={(e) => set(i, { startTime: e.target.value })} />
                  <span className="muted">to</span>
                  <input type="time" aria-label={`${day.long} end`} value={s.endTime} disabled={disabled} onChange={(e) => set(i, { endTime: e.target.value })} />
                  <button type="button" className="icon-btn" aria-label={`Remove ${day.long} slot`} disabled={disabled} onClick={() => remove(i)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div className="hours-actions">
              <button type="button" className="btn quiet sm" disabled={disabled} onClick={() => add(day.value)}>
                <Plus size={14} /> {rows.length ? "Split" : "Open"}
              </button>
              {rows.length > 0 && (
                <button type="button" className="btn quiet sm hide-mobile" disabled={disabled} onClick={() => copyToAll(day.value)}>
                  Copy to all
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
