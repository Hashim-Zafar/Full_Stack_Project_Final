import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRightLeft, HardHat } from "lucide-react";
import type { Booking } from "../../../types";
import { ActionFeedback, Avatar, Card, CardHead, Modal } from "../../../components/ui";
import { useTeam } from "../shared/use-team";
import { EmployeePicker } from "../shared/employee-picker";
import { employeeName } from "../../requests/booking-helpers";

type Act = (suffix: string, body?: unknown, method?: string, message?: string) => Promise<boolean>;

/** Who is doing the job; reassignment is allowed only while ACCEPTED (before anyone sets off). */
export function AssignmentCard({ booking: b, busy, error, act }: { booking: Booking; busy: boolean; error: string; act: Act }) {
  const team = useTeam();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState("");
  const name = employeeName(b.assignedEmployee);
  const canReassign = b.status === "ACCEPTED";
  if (!b.assignedEmployeeId && b.status === "REQUESTED") return null;
  return (
    <Card>
      <CardHead title="Assigned technician" icon={<HardHat size={20} />} />
      {name ? (
        <div className="row">
          <Avatar name={name} />
          <div className="grow">
            <strong>{name}</strong>
            {b.assignedEmployeeId && (
              <div>
                <Link className="small" to={`/provider/team/${b.assignedEmployeeId}`}>
                  View schedule
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="muted small">No employee was assigned (accepted before the team upgrade).</p>
      )}
      {canReassign && (
        <button className="btn ghost sm" style={{ marginTop: 14 }} onClick={() => (setTarget(""), setOpen(true))}>
          <ArrowRightLeft size={14} /> Reassign
        </button>
      )}
      {!canReassign && b.assignedEmployeeId && <p className="muted tiny" style={{ marginTop: 10 }}>Reassignment closes once the technician is on the way.</p>}
      {open && (
        <Modal title="Reassign job" description="The customer is notified of the change. Availability is re-checked for the new technician." onClose={() => setOpen(false)}>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (target && (await act("/assignment", { employeeId: target }, "PATCH", "Job reassigned."))) setOpen(false);
            }}
          >
            <EmployeePicker employees={team.data} serviceId={b.service?.id ?? ""} requestType={b.requestType} value={target} onChange={setTarget} excludeId={b.assignedEmployeeId} />
            <ActionFeedback error={error || team.error} />
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
                Back
              </button>
              <button className="btn primary" disabled={busy || !target}>
                {busy ? "Saving…" : "Reassign"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
