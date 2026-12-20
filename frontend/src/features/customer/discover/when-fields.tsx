import { CalendarClock, Infinity as Any, Zap } from "lucide-react";
import { Field, Segmented } from "../../../components/ui";
import { DURATIONS, durationLabel } from "../../../constants/schedule";
import { suggestedSlot, toLocalInput } from "../../../utils/time";
import type { RequestType } from "../../../types";

type When = "ANY" | RequestType;
type Value = { anyTime?: boolean; requestType: RequestType; scheduledAt: string; durationMinutes: number };

/** "When do you need help?" — shared by the discovery filters and the booking wizard. */
export function WhenFields({ value, onChange, allowAny, error }: { value: Value; onChange: (v: Partial<Value>) => void; allowAny?: boolean; error?: string | null }) {
  const when: When = allowAny && value.anyTime ? "ANY" : value.requestType;
  const options: { value: When; label: React.ReactNode }[] = [
    ...(allowAny ? [{ value: "ANY" as When, label: <><Any size={14} /> Any time</> }] : []),
    { value: "IMMEDIATE", label: <><Zap size={14} /> Now</> },
    { value: "SCHEDULED", label: <><CalendarClock size={14} /> Schedule</> },
  ];
  return (
    <div className="stack-sm">
      <Segmented
        label="When"
        value={when}
        options={options}
        onChange={(w) =>
          onChange(
            w === "ANY"
              ? { anyTime: true }
              : { anyTime: false, requestType: w, scheduledAt: w === "SCHEDULED" && !value.scheduledAt ? suggestedSlot(3) : value.scheduledAt },
          )
        }
      />
      {when === "SCHEDULED" && (
        <Field label="Date and time (Pakistan time)" error={error ?? undefined}>
          <input type="datetime-local" min={toLocalInput(new Date())} value={value.scheduledAt} onChange={(e) => onChange({ scheduledAt: e.target.value })} />
        </Field>
      )}
      {when !== "ANY" && (
        <Field label="Expected duration">
          <select value={value.durationMinutes} onChange={(e) => onChange({ durationMinutes: Number(e.target.value) })}>
            {DURATIONS.map((m) => (
              <option key={m} value={m}>
                {durationLabel(m)}
              </option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}
