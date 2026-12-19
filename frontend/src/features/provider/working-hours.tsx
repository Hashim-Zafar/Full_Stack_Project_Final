import { useState } from "react";
import { useResource } from "../../api/use-resource";
import { useMutation } from "../../api/use-mutation";
import { Card } from "../../components/ui";
import { Feedback, ResourceState } from "../../components/portal-ui";
import type { WorkingSlot } from "../../types/portal";
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
function HoursEditor({
  initial,
  refresh,
}: {
  initial: WorkingSlot[];
  refresh: () => void;
}) {
  const [slots, setSlots] = useState(
      initial.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime.slice(0, 5),
        endTime: s.endTime.slice(0, 5),
      })),
    ),
    m = useMutation(refresh);
  function update(index: number, patch: Partial<WorkingSlot>) {
    setSlots(slots.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        void m.run("/providers/me/availability", "PUT", { slots });
      }}
    >
      <p className="muted">
        Pakistan time. Add multiple non-overlapping slots per day; an empty day
        is unavailable.
      </p>
      {days.map((day, index) => (
        <div key={day} className="line stack">
          <div className="row spread">
            <b>{day}</b>
            <button
              className="btn ghost"
              type="button"
              disabled={slots.length >= 56}
              onClick={() =>
                setSlots([
                  ...slots,
                  { dayOfWeek: index, startTime: "09:00", endTime: "17:00" },
                ])
              }
            >
              Add slot
            </button>
          </div>
          {slots.map(
            (s, i) =>
              s.dayOfWeek === index && (
                <div className="hours-row" key={i}>
                  <label>
                    Start
                    <input
                      required
                      type="time"
                      value={s.startTime}
                      onChange={(e) => update(i, { startTime: e.target.value })}
                    />
                  </label>
                  <label>
                    End
                    <input
                      required
                      type="time"
                      value={s.endTime}
                      onChange={(e) => update(i, { endTime: e.target.value })}
                    />
                  </label>
                  <button
                    className="btn danger"
                    type="button"
                    onClick={() => setSlots(slots.filter((_, n) => n !== i))}
                  >
                    Remove
                  </button>
                </div>
              ),
          )}
          {!slots.some((s) => s.dayOfWeek === index) && (
            <small className="muted">Unavailable</small>
          )}
        </div>
      ))}
      <Feedback {...m} />
      <button className="btn lime" disabled={m.busy}>
        Save working hours
      </button>
    </form>
  );
}
export function WorkingHours() {
  const hours = useResource<WorkingSlot[]>("/providers/me/availability");
  return (
    <Card>
      <h2>Weekly working hours</h2>
      <ResourceState {...hours} retry={hours.reload} />
      {hours.data && (
        <HoursEditor initial={hours.data} refresh={hours.reload} />
      )}
    </Card>
  );
}
