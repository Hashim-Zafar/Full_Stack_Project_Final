import { useState } from "react";
import type { Booking, Dispute, Payment, Quotation } from "../../types/api";
import { Card, ErrorBox } from "../../components/ui";
import { money, label } from "../../utils/format";
const end = ["CANCELLED", "REJECTED", "EXPIRED"];
export function BookingActions({
  booking: b,
  quotes,
  disputes,
  payment,
  act,
  busy,
  error,
}: {
  booking: Booking;
  quotes: Quotation[];
  disputes: Dispute[];
  payment: Payment | null;
  act: (path: string, body?: unknown) => Promise<boolean>;
  busy: boolean;
  error: string;
}) {
  const [reason, setReason] = useState(""),
    [mode, setMode] = useState<"cancel" | "dispute" | null>(null),
    [rating, setRating] = useState(5),
    [comment, setComment] = useState(""),
    [reviewed, setReviewed] = useState(false);
  const prior = [...(b.history || [])]
    .reverse()
    .find((h) => h.newStatus === "QUOTATION_PENDING")?.previousStatus;
  const revision = b.status === "QUOTATION_PENDING" && prior === "IN_PROGRESS";
  const cancel =
    [
      "REQUESTED",
      "ACCEPTED",
      "EN_ROUTE",
      "INSPECTING",
      "QUOTATION_PENDING",
      "CONFIRMED",
    ].includes(b.status) && !revision;
  const dispute =
    ["IN_PROGRESS", "COMPLETED", "SETTLED"].includes(b.status) || revision;
  const review =
    b.status === "SETTLED" ||
    (b.status === "COMPLETED" && !!b.completionConfirmedAt);
  const approved = quotes.find((q) => q.status === "APPROVED");
  return (
    <aside className="stack sticky">
      <Card className="outlined">
        <h2>What you can do now</h2>
        <ErrorBox message={error} />
        {b.status === "COMPLETED" && !b.completionConfirmedAt && (
          <button
            className="btn lime"
            disabled={busy}
            onClick={() => act("/confirm-completion")}
          >
            Confirm job completed
          </button>
        )}
        {b.status === "COMPLETED" && b.completionConfirmedAt && approved && (
          <>
            <p>
              Pay {money(approved.totalAmount)} (simulated; no real money
              moves).
            </p>
            <button
              className="btn lime"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Confirm simulated payment?"))
                  void act("/payments");
              }}
            >
              Settle payment
            </button>
          </>
        )}
        {b.status === "QUOTATION_PENDING" && (
          <p>Review the latest quotation and approve or reject it.</p>
        )}
        {b.status === "REQUESTED" && (
          <p>Waiting for the provider to accept your booking.</p>
        )}
        {!cancel &&
          !dispute &&
          !review &&
          !end.includes(b.status) &&
          b.status !== "QUOTATION_PENDING" && (
            <p>Waiting for the next update.</p>
          )}
        {cancel && (
          <button
            className="btn ghost"
            disabled={busy}
            onClick={() => setMode("cancel")}
          >
            Cancel booking
          </button>
        )}
        {dispute && !disputes.length && (
          <button
            className="btn danger"
            disabled={busy}
            onClick={() => setMode("dispute")}
          >
            Raise a dispute
          </button>
        )}
        {mode && (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act(mode === "cancel" ? "/cancel" : "/disputes", {
                  reason: reason.trim(),
                })
              ) {
                setMode(null);
                setReason("");
              }
            }}
          >
            <label>
              {mode === "cancel" ? "Cancellation reason" : "Reason for dispute"}
              <textarea
                required
                minLength={mode === "dispute" ? 10 : 1}
                maxLength={mode === "cancel" ? 500 : 2000}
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
              <button disabled={busy} className="btn danger">
                Confirm
              </button>
            </div>
          </form>
        )}
        {end.includes(b.status) && (
          <p className="muted">This request has ended.</p>
        )}
      </Card>
      {payment && (
        <Card>
          <h2>Payment summary</h2>
          <p className="row spread">
            Total <strong>{money(payment.totalAmount)}</strong>
          </p>
          <p className="row spread">
            Platform commission <b>{money(payment.commissionAmount)}</b>
          </p>
          <p className="row spread">
            Provider earnings <b>{money(payment.providerEarnings)}</b>
          </p>
          <small className="muted">
            Simulated settlement · {label(payment.status)}
          </small>
        </Card>
      )}
      {review && !reviewed && (
        <Card>
          <h2>Rate your experience</h2>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act("/review", {
                  rating,
                  comment: comment.trim() || undefined,
                })
              )
                setReviewed(true);
            }}
          >
            <label>
              Rating
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
            </label>
            <label>
              Comment
              <textarea
                value={comment}
                maxLength={1000}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <button disabled={busy} className="btn lime">
              Submit review
            </button>
          </form>
        </Card>
      )}
      {reviewed && <Card>Review submitted. Thank you!</Card>}
      {disputes.map((d) => (
        <Card key={d.id}>
          <h2>Dispute · {label(d.status)}</h2>
          <p>{d.reason}</p>
          {d.resolution && <p>Resolution: {d.resolution}</p>}
        </Card>
      ))}
    </aside>
  );
}
