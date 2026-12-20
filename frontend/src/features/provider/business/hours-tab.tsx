import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import type { WorkingSlot } from "../../../types";
import { ActionFeedback, AsyncBlock, Card, CardHead } from "../../../components/ui";
import { HoursEditor } from "../../../components/schedule/hours-editor";
import { useResource } from "../../../hooks/use-resource";
import { useAction } from "../../../hooks/use-action";
import { normalizeHours, validateHours } from "../../../validation/hours";
import { useProvider } from "../provider-context";

/** Business opening hours. Accepted future jobs must stay inside them (server-enforced). */
export function HoursTab() {
  const { isTeam } = useProvider();
  const res = useResource<WorkingSlot[]>("/providers/me/availability");
  const action = useAction({ onSuccess: res.reload });
  const [hours, setHours] = useState<WorkingSlot[] | null>(null);
  const [local, setLocal] = useState("");
  useEffect(() => {
    if (res.data) setHours(normalizeHours(res.data));
  }, [res.data]);
  return (
    <Card>
      <CardHead title="Business hours" description={isTeam ? "Scheduled jobs must fit both business hours and the employee’s own hours." : "Scheduled bookings are only offered inside these hours."} />
      <AsyncBlock loading={res.loading} error={res.error} retry={res.reload} hasData={!!hours}>
        <div className="stack">
          {hours && <HoursEditor value={hours} onChange={setHours} />}
          <ActionFeedback error={local || action.error} success={action.success} />
          <div className="form-actions">
            <button
              className="btn primary"
              disabled={action.busy}
              onClick={() => {
                const problem = validateHours(hours ?? [], { required: false });
                if (problem) return setLocal(problem);
                setLocal("");
                void action.run("/providers/me/availability", "PUT", { slots: normalizeHours(hours ?? []) }, "Hours saved.");
              }}
            >
              <Save size={16} /> Save hours
            </button>
          </div>
        </div>
      </AsyncBlock>
    </Card>
  );
}
