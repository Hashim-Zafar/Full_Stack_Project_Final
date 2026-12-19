import { useState } from "react";
import { Card } from "../../components/ui";
import { Feedback } from "../../components/portal-ui";
import type { Booking, Quotation, Dispute } from "../../types/api";
import { useMutation } from "../../api/use-mutation";
import { QuotationEditor } from "./quotation-editor";
export function JobActions({
  booking: b,
  quotes,
  disputes,
  refresh,
}: {
  booking: Booking;
  quotes: Quotation[];
  disputes: Dispute[];
  refresh: () => void;
}) {
  const m = useMutation(refresh),
    path = "/requests/" + b.id,
    [reason, setReason] = useState(""),
    [mode, setMode] = useState<"reject" | "cancel" | "disputes" | null>(null);
  const pending = quotes.some((q) => q.status === "PENDING"),
    approved = quotes.some((q) => q.status === "APPROVED"),
    pausedFrom = [...(b.history || [])]
      .reverse()
      .find((h) => h.newStatus === "QUOTATION_PENDING")?.previousStatus;
  const next: Record<string, [string, string]> = {
    ACCEPTED: ["EN_ROUTE", "Mark en route"],
    EN_ROUTE: ["INSPECTING", "Begin inspection"],
    CONFIRMED: ["IN_PROGRESS", "Start work"],
    IN_PROGRESS: ["COMPLETED", "Mark completed"],
  };
  if (b.status === "QUOTATION_PENDING" && !pending && approved)
    next.QUOTATION_PENDING =
      pausedFrom === "IN_PROGRESS"
        ? ["IN_PROGRESS", "Resume work"]
        : ["CONFIRMED", "Resume approved quotation"];
  const transition = next[b.status];
  const canCancel =
    ["ACCEPTED", "EN_ROUTE", "INSPECTING", "CONFIRMED"].includes(b.status) ||
    (b.status === "QUOTATION_PENDING" && pausedFrom !== "IN_PROGRESS");
  const canDispute =
    ["IN_PROGRESS", "COMPLETED", "SETTLED"].includes(b.status) ||
    (b.status === "QUOTATION_PENDING" && pausedFrom === "IN_PROGRESS");
  const canQuote =
    ["INSPECTING", "QUOTATION_PENDING", "CONFIRMED", "IN_PROGRESS"].includes(
      b.status,
    ) && !pending;
  return (
    <aside className="stack">
      <Card className="outlined">
        <h2>Job actions</h2>
        <Feedback {...m} />
        {b.status === "REQUESTED" && (
          <>
            <button
              className="btn lime"
              disabled={m.busy}
              onClick={() => m.run(path + "/accept")}
            >
              Accept request
            </button>
            <button
              className="btn danger"
              disabled={m.busy}
              onClick={() => setMode("reject")}
            >
              Reject request
            </button>
          </>
        )}
        {transition && (
          <button
            className="btn lime"
            disabled={m.busy}
            onClick={() =>
              m.run(path + "/status", "PATCH", { status: transition[0] })
            }
          >
            {transition[1]}
          </button>
        )}
        {pending && (
          <p className="muted">Waiting for customer quotation approval.</p>
        )}
        {b.status === "COMPLETED" && (
          <p className="muted">
            Waiting for customer confirmation and simulated payment.
          </p>
        )}
        {canCancel && (
          <button
            className="btn ghost"
            disabled={m.busy}
            onClick={() => setMode("cancel")}
          >
            Cancel job
          </button>
        )}
        {canDispute && !disputes.length && (
          <button
            className="btn danger"
            disabled={m.busy}
            onClick={() => setMode("disputes")}
          >
            Raise dispute
          </button>
        )}
        {mode && (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await m.run(path + "/" + mode, "POST", {
                  reason: reason.trim(),
                })
              ) {
                setMode(null);
                setReason("");
              }
            }}
          >
            <label>
              Reason
              <textarea
                required
                minLength={mode === "disputes" ? 10 : 1}
                maxLength={mode === "disputes" ? 2000 : 500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <div className="row">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setMode(null)}
              >
                Back
              </button>
              <button className="btn danger" disabled={m.busy}>
                Confirm
              </button>
            </div>
          </form>
        )}
        {!transition &&
          !canCancel &&
          !canDispute &&
          b.status !== "REQUESTED" &&
          !pending &&
          b.status !== "COMPLETED" && (
            <p className="muted">No further job actions available.</p>
          )}
      </Card>
      {canQuote && (
        <QuotationEditor
          submit={(body) =>
            m.run(path + "/quotations", "POST", body, "Quotation submitted.")
          }
          busy={m.busy}
          revision={quotes.length > 0}
        />
      )}
    </aside>
  );
}
