import { useState } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import type { TimeOff } from "../../../types";
import { ActionFeedback, Card, CardHead, ConfirmDialog, Field, Modal } from "../../../components/ui";
import { useAction } from "../../../hooks/use-action";
import { dateTime } from "../../../utils/format";
import { isValidLocal, karachiIso, suggestedSlot, toLocalInput } from "../../../utils/time";

/** Leave blocks for one employee. The API rejects overlaps with other leave or assigned jobs. */
export function TimeOffCard({ path, items, onChanged }: { path: string; items: TimeOff[]; onChanged: () => void }) {
  const action = useAction({ onSuccess: onChanged });
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<TimeOff | null>(null);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [reason, setReason] = useState("");
  const [local, setLocal] = useState("");
  const [touched, setTouched] = useState(false);
  const startError = !isValidLocal(startsAt) ? "Enter the start time." : null;
  const endError = !isValidLocal(endsAt) ? "Enter the end time." : !startError && endsAt <= startsAt ? "End must be after start." : !startError && Date.parse(karachiIso(endsAt)) - Date.parse(karachiIso(startsAt)) > 90 * 86400000 ? "Time off cannot exceed 90 days." : null;

  const open = () => {
    const start = suggestedSlot(24).slice(0, 11) + "09:00";
    setStartsAt(start);
    setEndsAt(start.slice(0, 11) + "18:00");
    setReason("");
    setLocal("");
    setTouched(false);
    action.clear();
    setAdding(true);
  };

  return (
    <Card>
      <CardHead
        title="Time off"
        description="Leave, sick days or training. Employees aren’t offered for jobs during these times."
        action={
          <button className="btn ghost sm" onClick={open}>
            <Plus size={14} /> Add time off
          </button>
        }
      />
      {items.length ? (
        <div className="stack-sm">
          {items.map((t) => (
            <div className="line" key={t.id}>
              <span className="row-top" style={{ gap: 8 }}>
                <CalendarOff size={16} className="muted" />
                <span>
                  <span className="small strong">
                    {dateTime(t.startsAt)} → {dateTime(t.endsAt)}
                  </span>
                  {t.reason && <span className="muted small"> · {t.reason}</span>}
                </span>
              </span>
              <button className="icon-btn" aria-label="Remove time off" onClick={() => (action.clear(), setRemoving(t))}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small">No upcoming time off.</p>
      )}
      {adding && (
        <Modal title="Add time off" description="Pakistan time. Up to 90 days per block." onClose={() => setAdding(false)}>
          <form
            className="stack"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              setTouched(true);
              if (startError || endError) return setLocal("Please fix the highlighted fields.");
              setLocal("");
              if (await action.run(`${path}/time-off`, "POST", { startsAt: karachiIso(startsAt), endsAt: karachiIso(endsAt), reason: reason.trim() || undefined }, "Time off added.")) setAdding(false);
            }}
          >
            <div className="form-grid">
              <Field label="Starts" error={touched ? startError ?? undefined : undefined}>
                <input type="datetime-local" min={toLocalInput(new Date())} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
              </Field>
              <Field label="Ends" error={touched ? endError ?? undefined : undefined}>
                <input type="datetime-local" min={startsAt} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
              </Field>
            </div>
            <Field label="Reason (optional)">
              <input maxLength={300} placeholder="e.g. Family event" value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <ActionFeedback error={local || action.error} />
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button className="btn primary" disabled={action.busy}>
                {action.busy ? "Saving…" : "Add time off"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {removing && (
        <ConfirmDialog title="Remove this time off?" danger confirmLabel="Remove" busy={action.busy} error={action.error} onConfirm={() => action.run(`${path}/time-off/${removing.id}`, "DELETE", undefined, "Time off removed.").then((r) => !!r)} onClose={() => setRemoving(null)} />
      )}
    </Card>
  );
}
