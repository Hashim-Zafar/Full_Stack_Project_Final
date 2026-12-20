import { useState } from "react";
import { CheckCircle2, CreditCard, Flag, XCircle } from "lucide-react";
import type { Booking, Dispute, Quotation } from "../../types";
import { ActionFeedback, Card, CardHead, ConfirmDialog, Field, StarInput, Alert } from "../../components/ui";
import { CLOSED_STATUSES, STATUS_META } from "../../constants/status";
import { money } from "../../utils/format";
import { isRevisionPause } from "./booking-helpers";

const COMMISSION_RATE = 0.05;
const CANCELLABLE = ["REQUESTED", "ACCEPTED", "EN_ROUTE", "INSPECTING", "QUOTATION_PENDING", "CONFIRMED"];

/** Everything a customer can do next, derived from the booking status. */
export function CustomerActions({
  booking: b,
  quotes,
  disputes,
  busy,
  error,
  act,
}: {
  booking: Booking;
  quotes: Quotation[];
  disputes: Dispute[];
  busy: boolean;
  error: string;
  act: (suffix: string, body?: unknown, method?: string, message?: string) => Promise<boolean>;
}) {
  const [dialog, setDialog] = useState<"cancel" | "dispute" | "pay" | "confirm" | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewDone, setReviewDone] = useState(false);
  const revision = isRevisionPause(b);
  const approved = quotes.find((q) => q.status === "APPROVED");
  const canCancel = CANCELLABLE.includes(b.status) && !revision;
  const canDispute = (["IN_PROGRESS", "COMPLETED", "SETTLED"].includes(b.status) || revision) && !disputes.length;
  const canConfirm = b.status === "COMPLETED" && !b.completionConfirmedAt;
  const canPay = b.status === "COMPLETED" && !!b.completionConfirmedAt && !!approved;
  const canReview = (b.status === "SETTLED" || (b.status === "COMPLETED" && !!b.completionConfirmedAt)) && !reviewDone;
  const ended = CLOSED_STATUSES.includes(b.status);

  return (
    <div className="stack">
      <Card variant={canConfirm || canPay ? "lime" : undefined}>
        <CardHead title="Next step" />
        <div className="stack">
          <p className="small">{STATUS_META[b.status].customerHint}</p>
          {!dialog && <ActionFeedback error={error} />}
          {canConfirm && (
            <button className="btn block" disabled={busy} onClick={() => setDialog("confirm")}>
              <CheckCircle2 size={16} /> Confirm the job is done
            </button>
          )}
          {canPay && (
            <>
              <div className="pay-box">
                <div className="line">
                  <span>Approved quotation</span>
                  <b className="num">{money(approved!.totalAmount)}</b>
                </div>
                <div className="line muted small">
                  <span>Includes platform commission (5%)</span>
                  <span className="num">{money(Math.round(approved!.totalAmount * COMMISSION_RATE))}</span>
                </div>
              </div>
              <button className="btn block" disabled={busy} onClick={() => setDialog("pay")}>
                <CreditCard size={16} /> Pay {money(approved!.totalAmount)}
              </button>
            </>
          )}
          {canCancel && (
            <button className="btn ghost block" disabled={busy} onClick={() => setDialog("cancel")}>
              <XCircle size={16} /> Cancel booking
            </button>
          )}
          {canDispute && (
            <button className="btn danger block" disabled={busy} onClick={() => setDialog("dispute")}>
              <Flag size={16} /> Report a problem
            </button>
          )}
          {ended && <p className="muted small">This booking is closed. You can book again from the provider’s profile.</p>}
        </div>
      </Card>

      {canReview && (
        <Card>
          <CardHead title="Rate your experience" description="Your first name and rating appear on the provider’s profile." />
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await act("/review", { rating, comment: comment.trim() || undefined }, "POST", "Thanks for your review!")) setReviewDone(true);
            }}
          >
            <StarInput value={rating} onChange={setRating} />
            <Field label="Comment (optional)">
              <textarea maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
            <button className="btn primary" disabled={busy}>
              Submit review
            </button>
          </form>
        </Card>
      )}
      {reviewDone && <Alert kind="success">Review submitted. Thank you!</Alert>}

      {dialog === "confirm" && (
        <ConfirmDialog title="Confirm completion?" description="Confirm the provider finished the work. You can then settle the payment." confirmLabel="Yes, it’s done" busy={busy} error={error} onConfirm={() => act("/confirm-completion")} onClose={() => setDialog(null)} />
      )}
      {dialog === "pay" && approved && (
        <ConfirmDialog
          title={`Pay ${money(approved.totalAmount)}?`}
          description="This is a simulated payment for the demonstration. No real money is charged."
          confirmLabel="Pay now"
          busy={busy}
          error={error}
          onConfirm={() => act("/payments", undefined, "POST", "Payment settled.")}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "cancel" && (
        <ConfirmDialog
          title="Cancel this booking?"
          danger
          confirmLabel="Cancel booking"
          reason={{ label: "Reason", required: true, maxLength: 500, placeholder: "Let the provider know why" }}
          busy={busy}
          error={error}
          onConfirm={(reason) => act("/cancel", { reason })}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "dispute" && (
        <ConfirmDialog
          title="Report a problem"
          description="A platform manager reviews every dispute and records a decision."
          danger
          confirmLabel="Open dispute"
          reason={{ label: "What went wrong?", required: true, minLength: 10, maxLength: 2000 }}
          busy={busy}
          error={error}
          onConfirm={(reason) => act("/disputes", { reason })}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
