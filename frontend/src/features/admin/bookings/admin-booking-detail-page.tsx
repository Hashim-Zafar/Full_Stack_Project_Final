import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Gavel, TimerOff } from "lucide-react";
import { ActionFeedback, Card, CardHead, ConfirmDialog, ErrorAlert, PageHeader, PageLoader } from "../../../components/ui";
import { useBookingDetail } from "../../requests/use-booking-detail";
import { BookingHero } from "../../requests/booking-hero";
import { StatusTimeline } from "../../requests/status-timeline";
import { QuotationsPanel } from "../../requests/quotations-panel";
import { MessagesPanel } from "../../requests/messages-panel";
import { AttachmentsPanel } from "../../requests/attachments-panel";
import { PaymentSummary } from "../../requests/payment-summary";
import { DisputesList } from "../../requests/disputes-list";

/** Read-only booking inspection; the only admin status action is expiring a stale request. */
export function AdminBookingDetailPage() {
  const { id = "" } = useParams();
  const d = useBookingDetail(id);
  const [expiring, setExpiring] = useState(false);
  const b = d.booking.data;
  if (d.booking.loading && !b) return <PageLoader />;
  if (!b) return <ErrorAlert message={d.booking.error || "Booking not found."} retry={d.booking.reload} />;
  const disputes = d.disputes.data ?? [];
  return (
    <div className="stack-lg">
      <PageHeader back={{ to: "/admin/bookings", label: "Bookings" }} />
      <BookingHero booking={b} role="ADMIN" />
      <div className="split">
        <div className="stack">
          <QuotationsPanel quotes={d.quotes.data ?? []} canDecide={false} busy={false} error="" decide={async () => false} />
          <MessagesPanel requestId={b.id} readOnly />
          <AttachmentsPanel requestId={b.id} canUpload={false} provider={false} />
          <StatusTimeline booking={b} />
        </div>
        <aside className="stack">
          {b.status === "REQUESTED" && (
            <Card>
              <CardHead title="Stale request?" description="Expire a request the provider never answered so the customer can rebook." />
              <ActionFeedback error={d.action.error} success={d.action.success} />
              <button className="btn danger" onClick={() => setExpiring(true)}>
                <TimerOff size={16} /> Expire request
              </button>
            </Card>
          )}
          {d.payment.data && <PaymentSummary payment={d.payment.data} />}
          <DisputesList disputes={disputes} />
          {disputes.some((x) => x.status === "OPEN") && (
            <Link className="btn primary" to="/admin/disputes">
              <Gavel size={16} /> Decide dispute
            </Link>
          )}
        </aside>
      </div>
      {expiring && (
        <ConfirmDialog title="Expire this request?" danger confirmLabel="Expire" reason={{ label: "Note (optional)", maxLength: 500 }} busy={d.action.busy} error={d.action.error} onConfirm={(note) => d.act("/status", { status: "EXPIRED", note: note || undefined }, "PATCH", "Request expired.")} onClose={() => setExpiring(false)} />
      )}
    </div>
  );
}
