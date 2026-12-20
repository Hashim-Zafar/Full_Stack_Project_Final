import type { WorkingSlot } from "../../types";
import { DAYS } from "../../constants/schedule";
import { hhmm } from "../../utils/time";

export function HoursSummary({ slots }: { slots: WorkingSlot[] }) {
  return (
    <div className="hours-summary">
      {DAYS.map((d) => {
        const day = slots.filter((s) => s.dayOfWeek === d.value).sort((a, b) => a.startTime.localeCompare(b.startTime));
        return (
          <div key={d.value} className={"hs-day" + (day.length ? "" : " off")}>
            <span>{d.short}</span>
            <span className="mono small">{day.length ? day.map((s) => `${hhmm(s.startTime)}–${hhmm(s.endTime)}`).join(", ") : "Off"}</span>
          </div>
        );
      })}
    </div>
  );
}
