import { useParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Alert, ErrorAlert, PageHeader, PageLoader } from "../../../components/ui";
import { CLOSED_STATUSES } from "../../../constants/status";
import { useBookingDetail } from "../../requests/use-booking-detail";
import { BookingHero } from "../../requests/booking-hero";
import { StatusTimeline } from "../../requests/status-timeline";
import { QuotationsPanel } from "../../requests/quotations-panel";
import { QuotationEditor } from "../../requests/quotation-editor";
import { MessagesPanel } from "../../requests/messages-panel";
import { AttachmentsPanel } from "../../requests/attachments-panel";
import { PaymentSummary } from "../../requests/payment-summary";
import { DisputesList } from "../../requests/disputes-list";
import { useProvider } from "../provider-context";
import { ProviderJobActions } from "./provider-job-actions";
import { AssignmentCard } from "./assignment-card";

const QUOTABLE = ["INSPECTING", "QUOTATION_PENDING", "CONFIRMED", "IN_PROGRESS"];

export function JobDetailPage() {
  const { id = "" } = useParams();
  const { isTeam } = useProvider();
  const d = useBookingDetail(id);
  const b = d.booking.data;
  if (d.booking.loading && !b) return <PageLoader />;
  if (!b) return <ErrorAlert message={d.booking.error || "Job not found."} retry={d.booking.reload} />;
  const quotes = d.quotes.data ?? [];
  const closed = CLOSED_STATUSES.includes(b.status);
  const canQuote = QUOTABLE.includes(b.status) && !quotes.some((q) => q.status === "PENDING");

  return (
    <div className="stack-lg">
      <PageHeader
        back={{ to: b.status === "REQUESTED" ? "/provider/requests" : "/provider/jobs", label: b.status === "REQUESTED" ? "Incoming requests" : "Jobs" }}
        actions={
          <button className="btn ghost sm" onClick={d.reload}>
            <RefreshCw size={14} /> Refresh
          </button>
        }
      />
      {d.action.success && <Alert kind="success">{d.action.success}</Alert>}
      <BookingHero booking={b} role="PROVIDER" />
      <div className="split">
        <div className="stack">
          <QuotationsPanel quotes={quotes} canDecide={false} busy={false} error="" decide={async () => false} />
          {canQuote && <QuotationEditor revision={quotes.length > 0} busy={d.action.busy} error={d.action.error} submit={(body) => d.act("/quotations", body, "POST", "Quotation sent to the customer.")} />}
          {b.status !== "REQUESTED" && <MessagesPanel requestId={b.id} readOnly={closed} />}
          <AttachmentsPanel requestId={b.id} canUpload={!closed && b.status !== "REQUESTED"} provider />
          <StatusTimeline booking={b} />
        </div>
        <aside className="stack sticky">
          <ProviderJobActions booking={b} quotes={quotes} disputes={d.disputes.data ?? []} busy={d.action.busy} error={d.action.error} act={d.act} />
          {isTeam && <AssignmentCard booking={b} busy={d.action.busy} error={d.action.error} act={d.act} />}
          {d.payment.data && <PaymentSummary payment={d.payment.data} />}
          <DisputesList disputes={d.disputes.data ?? []} />
        </aside>
      </div>
    </div>
  );
}
