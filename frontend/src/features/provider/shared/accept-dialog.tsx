import { useState } from "react";
import type { Booking } from "../../../types";
import { ActionFeedback, Modal } from "../../../components/ui";
import { dateTime } from "../../../utils/format";
import { durationLabel } from "../../../constants/schedule";
import { useProvider } from "../provider-context";
import { useTeam } from "./use-team";
import { EmployeePicker } from "./employee-picker";

/** Team providers must choose an employee; independents confirm and accept themselves. */
export function AcceptDialog({ booking, busy, error, onAccept, onClose }: { booking: Booking; busy: boolean; error: string; onAccept: (employeeId?: string) => Promise<boolean>; onClose: () => void }) {
  const { isTeam } = useProvider();
  const team = useTeam();
  const [employeeId, setEmployeeId] = useState("");
  const [local, setLocal] = useState("");
  return (
    <Modal title="Accept this request?" description={`${booking.service?.name} · ${booking.scheduledAt ? dateTime(booking.scheduledAt) : "Immediate"} · ${durationLabel(booking.durationMinutes)}`} onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (isTeam && !employeeId) return setLocal("Choose who will do this job.");
          setLocal("");
          if (await onAccept(isTeam ? employeeId : undefined)) onClose();
        }}
      >
        {isTeam ? (
          <>
            <span className="small strong">Assign to</span>
            {team.loading ? <p className="muted small">Loading team…</p> : <EmployeePicker employees={team.data} serviceId={booking.service?.id ?? ""} requestType={booking.requestType} value={employeeId} onChange={setEmployeeId} />}
          </>
        ) : (
          <p className="small">You’ll be booked for this time. Accepting checks your hours and other jobs.</p>
        )}
        <ActionFeedback error={local || error || team.error} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Back
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Accepting…" : "Accept request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
