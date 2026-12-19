import { ReceiptButton } from "../customer/shared/receipt-button";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useResource } from "../../api/use-resource";
import { api, errorText, ApiError } from "../../api/client";
import type {
  Booking,
  Quotation,
  Dispute,
  Payment,
  Role,
} from "../../types/api";
import { Card, ErrorBox, Loading, StatusBadge } from "../../components/ui";
import { date, label } from "../../utils/format";
import { QuotationCard } from "./quotation-card";
import { BookingActions } from "./booking-actions";
import { Messages } from "./messages";
import { Attachments } from "./attachments";
function PaymentPanel({
  id,
  booking,
  quotes,
  disputes,
  act,
  busy,
  error,
}: {
  id: string;
  booking: Booking;
  quotes: Quotation[];
  disputes: Dispute[];
  act: (path: string, body?: unknown) => Promise<boolean>;
  busy: boolean;
  error: string;
}) {
  const payment = useResource<Payment>(
    booking.status === "SETTLED" || booking.status === "DISPUTED"
      ? "/requests/" + id + "/payments"
      : null,
  );
  return (
    <BookingActions
      booking={booking}
      quotes={quotes}
      disputes={disputes}
      payment={payment.data}
      act={act}
      busy={busy}
      error={error}
    />
  );
}
import { JobActions } from "../provider/job-actions";
import { PortalBookingSummary } from "./portal-booking-summary";
export function BookingDetail({ role = "CUSTOMER" }: { role?: Role }) {
  const { id } = useParams(),
    loc = useLocation(),
    path = "/requests/" + id;
  const booking = useResource<Booking>(path),
    quotes = useResource<Quotation[]>(path + "/quotations"),
    disputes = useResource<Dispute[]>(path + "/disputes");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  function refresh() {
    booking.reload();
    quotes.reload();
    disputes.reload();
  }
  async function execute(p: string, body?: unknown) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await api(p, "POST", body);
      refresh();
      return true;
    } catch (e) {
      setError(errorText(e));
      if (e instanceof ApiError && e.status === 409) refresh();
      return false;
    } finally {
      setBusy(false);
    }
  }
  const b = booking.data;
  if (booking.loading && !b)
    return (
      <main className="container">
        <Loading />
      </main>
    );
  if (!b)
    return (
      <main className="container">
        <ErrorBox message={booking.error} retry={booking.reload} />
      </main>
    );
  const closed = ["CANCELLED", "REJECTED", "EXPIRED"].includes(b.status);
  return (
    <main
      className={role === "CUSTOMER" ? "container stack" : "portal-page stack"}
    >
      <div className="row spread">
        <Link
          to={
            role === "CUSTOMER"
              ? "/bookings"
              : role === "PROVIDER"
                ? "/provider/jobs"
                : "/admin/bookings"
          }
        >
          ←{" "}
          {role === "CUSTOMER"
            ? "My bookings"
            : role === "PROVIDER"
              ? "My jobs"
              : "All bookings"}
        </Link>
        <div className="row wrap">
          {role === "CUSTOMER" &&
            [
              "SETTLED",
              "COMPLETED",
              "CANCELLED",
              "EXPIRED",
              "REJECTED",
              "DISPUTED",
            ].includes(b.status) && (
              <Link className="btn ghost" to={"/bookings/" + b.id + "/rebook"}>
                <RotateCcw size={16} /> Book again
              </Link>
            )}
          {role === "CUSTOMER" && b.status === "SETTLED" && (
            <ReceiptButton id={b.id} />
          )}
          <button className="btn ghost" onClick={refresh}>
            Refresh status
          </button>
        </div>
      </div>
      {loc.state?.notice && (
        <div role="status" className="soft">
          {loc.state.notice}
        </div>
      )}
      <section className="dark-card">
        <div className="row spread wrap">
          <div>
            <small className="muted-light">
              Booking #{b.id.slice(0, 8)} · {label(b.requestType)}
            </small>
            <h1>{b.service?.name || "Service request"}</h1>
            <p>{b.description}</p>
          </div>
          <StatusBadge status={b.status} />
        </div>
        <div className="grid2">
          <div>
            <small>Recipient</small>
            <p>
              <b>{b.recipientName}</b> {b.recipientPhone}
            </p>
            <p>{b.serviceAddress}</p>
          </div>
          <div>
            <small>Provider</small>
            <p>
              <b>{b.provider?.user?.name || "Provider"}</b>
            </p>
            <p>{date(b.scheduledAt)}</p>
          </div>
        </div>
      </section>
      <div className="split">
        <div className="stack">
          <Card>
            <h2>Booking progress</h2>
            <ol className="timeline">
              {b.history?.map((h, i) => (
                <li key={h.id || i}>
                  <span className="dot" />
                  <div>
                    <b>{label(h.newStatus)}</b>
                    <p className="muted">
                      {date(h.createdAt)}
                      {h.note ? " · " + h.note : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          <ErrorBox message={quotes.error || disputes.error} retry={refresh} />
          <ErrorBox message={error} />
          {quotes.loading ? (
            <Loading />
          ) : quotes.data?.length ? (
            quotes.data.map((q) => (
              <QuotationCard
                key={q.id}
                quote={q}
                busy={busy}
                decision={
                  role === "CUSTOMER" && b.status === "QUOTATION_PENDING"
                    ? (qid, action) => {
                        if (
                          window.confirm(
                            action === "approve"
                              ? "Approve this quotation?"
                              : "Reject this quotation?",
                          )
                        )
                          void execute(
                            "/quotations/" + qid + "/" + action,
                            action === "reject"
                              ? { reason: "Customer declined the quotation" }
                              : undefined,
                          );
                      }
                    : undefined
                }
              />
            ))
          ) : (
            <Card>
              <h2>Quotations</h2>
              <p className="muted">
                The provider will submit a quotation after inspection.
              </p>
            </Card>
          )}
          <Messages id={id!} closed={closed || role === "ADMIN"} />
          <Attachments
            id={id!}
            closed={closed || role === "ADMIN"}
            provider={role === "PROVIDER"}
          />
        </div>
        {role === "CUSTOMER" ? (
          <PaymentPanel
            id={id!}
            booking={b}
            quotes={quotes.data || []}
            disputes={disputes.data || []}
            act={(suffix, body) => execute(path + suffix, body)}
            busy={busy}
            error={error}
          />
        ) : (
          <div className="stack">
            {role === "PROVIDER" && (
              <JobActions
                booking={b}
                quotes={quotes.data || []}
                disputes={disputes.data || []}
                refresh={refresh}
              />
            )}
            <PortalBookingSummary
              booking={b}
              disputes={disputes.data || []}
              role={role}
              refresh={refresh}
            />
          </div>
        )}
      </div>
    </main>
  );
}
