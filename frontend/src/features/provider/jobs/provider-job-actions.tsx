import { useState } from "react";
import { Check, Flag, Play, X } from "lucide-react";
import type { Booking, Dispute, Quotation } from "../../../types";
import { ActionFeedback, Card, CardHead, ConfirmDialog } from "../../../components/ui";
import { pausedFrom } from "../../requests/booking-helpers";
import { AcceptDialog } from "../shared/accept-dialog";

type Act = (suffix: string, body?: unknown, method?: string, message?: string) => Promise<boolean>;

const NEXT: Partial<Record<string, [string, string]>> = {
  ACCEPTED: ["EN_ROUTE", "Mark on the way"],
  EN_ROUTE: ["INSPECTING", "Start inspection"],
  CONFIRMED: ["IN_PROGRESS", "Start work"],
  IN_PROGRESS: ["COMPLETED", "Mark work completed"],
};

/** Lifecycle controls for the provider: accept/decline, progress, cancel and dispute. */
export function ProviderJobActions({ booking: b, quotes, disputes, busy, error, act }: { booking: Booking; quotes: Quotation[]; disputes: Dispute[]; busy: boolean; error: string; act: Act }) {
  const [dialog, setDialog] = useState<"accept" | "reject" | "cancel" | "dispute" | null>(null);
  const pending = quotes.some((q) => q.status === "PENDING");
  const approved = quotes.some((q) => q.status === "APPROVED");
  const from = pausedFrom(b);
  let next = NEXT[b.status];
  if (b.status === "QUOTATION_PENDING" && !pending && approved) next = from === "IN_PROGRESS" ? ["IN_PROGRESS", "Resume work"] : ["CONFIRMED", "Continue with approved quote"];
  const canCancel = ["ACCEPTED", "EN_ROUTE", "INSPECTING", "CONFIRMED"].includes(b.status) || (b.status === "QUOTATION_PENDING" && from !== "IN_PROGRESS");
  const canDispute = (["IN_PROGRESS", "COMPLETED", "SETTLED"].includes(b.status) || (b.status === "QUOTATION_PENDING" && from === "IN_PROGRESS")) && !disputes.length;

  const hint =
    b.status === "REQUESTED"
      ? "Accept to reserve this slot, or decline so the customer can book elsewhere."
      : pending
        ? "Waiting for the customer to approve your quotation."
        : b.status === "INSPECTING"
          ? "Inspect the problem, then send a quotation below."
          : b.status === "COMPLETED"
            ? b.completionConfirmedAt
              ? "The customer confirmed completion. Waiting for the simulated payment."
              : "Waiting for the customer to confirm the work is done."
            : b.status === "SETTLED"
              ? "Paid and closed."
              : null;

  return (
    <Card>
      <CardHead title="Job controls" />
      <div className="stack">
        {hint && <p className="small muted">{hint}</p>}
        {!dialog && <ActionFeedback error={error} />}
        {b.status === "REQUESTED" && (
          <div className="grid-2">
            <button className="btn danger" disabled={busy} onClick={() => setDialog("reject")}>
              <X size={16} /> Decline
            </button>
            <button className="btn primary" disabled={busy} onClick={() => setDialog("accept")}>
              <Check size={16} /> Accept
            </button>
          </div>
        )}
        {next && (
          <button className="btn primary block" disabled={busy} onClick={() => act("/status", { status: next![0] }, "PATCH", "Status updated.")}>
            <Play size={16} /> {next[1]}
          </button>
        )}
        {canCancel && (
          <button className="btn ghost block" disabled={busy} onClick={() => setDialog("cancel")}>
            Cancel job
          </button>
        )}
        {canDispute && (
          <button className="btn danger block" disabled={busy} onClick={() => setDialog("dispute")}>
            <Flag size={16} /> Raise a dispute
          </button>
        )}
      </div>
      {dialog === "accept" && <AcceptDialog booking={b} busy={busy} error={error} onClose={() => setDialog(null)} onAccept={(employeeId) => act("/accept", employeeId ? { employeeId } : {}, "POST", "Request accepted.")} />}
      {dialog === "reject" && (
        <ConfirmDialog title="Decline this request?" danger confirmLabel="Decline" reason={{ label: "Reason (optional)", maxLength: 500 }} busy={busy} error={error} onConfirm={(reason) => act("/reject", { reason: reason || undefined })} onClose={() => setDialog(null)} />
      )}
      {dialog === "cancel" && (
        <ConfirmDialog title="Cancel this job?" description="The customer is notified. Repeated cancellations hurt your reputation." danger confirmLabel="Cancel job" reason={{ label: "Reason", required: true, maxLength: 500 }} busy={busy} error={error} onConfirm={(reason) => act("/cancel", { reason })} onClose={() => setDialog(null)} />
      )}
      {dialog === "dispute" && (
        <ConfirmDialog title="Raise a dispute" description="A platform manager will review it." danger confirmLabel="Open dispute" reason={{ label: "What happened?", required: true, minLength: 10, maxLength: 2000 }} busy={busy} error={error} onConfirm={(reason) => act("/disputes", { reason })} onClose={() => setDialog(null)} />
      )}
    </Card>
  );
}
