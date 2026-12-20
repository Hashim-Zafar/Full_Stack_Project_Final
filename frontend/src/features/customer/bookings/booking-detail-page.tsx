import { Link } from "react-router-dom";
import { ReceiptButton } from "../shared/receipt-button";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Alert, ErrorAlert, PageHeader, PageLoader } from "../../../components/ui";
import { CLOSED_STATUSES } from "../../../constants/status";
import { useBookingDetail } from "../../requests/use-booking-detail";
import { BookingHero } from "../../requests/booking-hero";
import { StatusTimeline } from "../../requests/status-timeline";
import { QuotationsPanel } from "../../requests/quotations-panel";
import { MessagesPanel } from "../../requests/messages-panel";
import { AttachmentsPanel } from "../../requests/attachments-panel";
import { PaymentSummary } from "../../requests/payment-summary";
import { DisputesList } from "../../requests/disputes-list";
import { CustomerActions } from "../../requests/customer-actions";

export function BookingDetailPage() {
  const { id = "" } = useParams();
  const loc = useLocation();
  const navigate = useNavigate();
  // Show the "request sent" notice once, then drop it from history state.
  const [notice] = useState(() => (loc.state as { notice?: string } | null)?.notice);
  useEffect(() => {
    if (loc.state) navigate(loc.pathname, { replace: true, state: null });
  }, [loc.pathname, loc.state, navigate]);
  const d = useBookingDetail(id);
  const b = d.booking.data;
  if (d.booking.loading && !b) return <PageLoader />;
  if (!b)
    return (
      <main className="page narrow">
        <ErrorAlert message={d.booking.error || "Booking not found."} retry={d.booking.reload} />
      </main>
    );
  const closed = CLOSED_STATUSES.includes(b.status);
  return (
    <main className="page">
      <PageHeader
        back={{ to: "/bookings", label: "My bookings" }}
        actions={
          <button className="btn ghost sm" onClick={d.reload}>
            <RefreshCw size={14} /> Refresh
          </button>
        }
      />
      {notice && <Alert kind="success">{notice}</Alert>}
      {d.action.success && <Alert kind="success">{d.action.success}</Alert>}
      <BookingHero booking={b} role="CUSTOMER" />
      <div className="split">
        <div className="stack">
          <QuotationsPanel
            quotes={d.quotes.data ?? []}
            canDecide={b.status === "QUOTATION_PENDING"}
            busy={d.action.busy}
            error={d.action.error}
            decide={(qid, action, reason) => d.action.run(`/quotations/${qid}/${action}`, "POST", action === "reject" ? { reason } : undefined).then((r) => (r && d.reload(), !!r))}
          />
          <MessagesPanel requestId={b.id} readOnly={closed} />
          <AttachmentsPanel requestId={b.id} canUpload={!closed} provider={false} />
          <StatusTimeline booking={b} />
        </div>
        <aside className="stack sticky">
          <CustomerActions booking={b} quotes={d.quotes.data ?? []} disputes={d.disputes.data ?? []} busy={d.action.busy} error={d.action.error} act={d.act} />
          {d.payment.data && <PaymentSummary payment={d.payment.data} />}
          {b.status === "SETTLED" && <ReceiptButton id={b.id} />}
          {(closed || ["COMPLETED", "SETTLED", "DISPUTED"].includes(b.status)) && <Link className="btn primary" to={`/bookings/${b.id}/rebook`}>Book again</Link>}
          <DisputesList disputes={d.disputes.data ?? []} />
        </aside>
      </div>
    </main>
  );
}
