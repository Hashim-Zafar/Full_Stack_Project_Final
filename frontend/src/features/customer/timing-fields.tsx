import type { Search } from "../../types/api";
export function TimingFields({
  value,
  onChange,
}: {
  value: Search;
  onChange: (s: Search) => void;
}) {
  return (
    <div className="stack">
      <label>
        When
        <select
          value={value.requestType}
          onChange={(e) =>
            onChange({
              ...value,
              requestType: e.target.value as Search["requestType"],
            })
          }
        >
          <option value="IMMEDIATE">Right now</option>
          <option value="SCHEDULED">Schedule for later</option>
        </select>
      </label>
      {value.requestType === "SCHEDULED" && (
        <label>
          Date and time (Pakistan time)
          <input
            required
            type="datetime-local"
            value={value.scheduledAt}
            onChange={(e) =>
              onChange({ ...value, scheduledAt: e.target.value })
            }
          />
        </label>
      )}
      <label>
        Estimated duration
        <select
          value={value.durationMinutes}
          onChange={(e) =>
            onChange({ ...value, durationMinutes: Number(e.target.value) })
          }
        >
          {[15, 30, 60, 90, 120, 240, 480].map((n) => (
            <option key={n} value={n}>
              {n} minutes
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
