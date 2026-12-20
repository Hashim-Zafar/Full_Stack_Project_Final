import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Inbox, MapPin, Timer, X } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import { useAction } from "../../../hooks/use-action";
import type { Booking } from "../../../types";
import { AsyncBlock, Badge, Card, ConfirmDialog, EmptyState, PageHeader, Pager, useToast } from "../../../components/ui";
import { cityLabel } from "../../../constants/places";
import { durationLabel } from "../../../constants/schedule";
import { dateTime, relative } from "../../../utils/format";
import { useUnread } from "../../notifications/unread-context";
import { AcceptDialog } from "../shared/accept-dialog";

/** New requests waiting for this provider’s decision. */
export function RequestsPage() {
  const list = usePaged<Booking, { status: string }>("/requests", { status: "REQUESTED" }, 10);
  const toast = useToast();
  const { refresh } = useUnread();
  const action = useAction({ onSuccess: () => (list.reload(), refresh()), onConflict: list.reload });
  const [accepting, setAccepting] = useState<Booking | null>(null);
  const [declining, setDeclining] = useState<Booking | null>(null);

  return (
    <div className="stack-lg">
      <PageHeader title="Incoming requests" description="Accept to reserve the time slot. Capacity, hours and leave are checked again when you accept." />
      <AsyncBlock
        loading={list.loading}
        error={list.error}
        retry={list.reload}
        hasData={list.items.length > 0}
        rows={3}
        empty={
          <Card>
            <EmptyState icon={Inbox} title="No new requests">
              New bookings appear here. Stay online to receive immediate jobs.
            </EmptyState>
          </Card>
        }
      >
        <div className="stack">
          {list.items.map((b) => (
            <Card key={b.id} className="request-card">
              <div className="row spread wrap">
                <div className="row wrap">
                  <strong className="h3">{b.service?.name}</strong>
                  <Badge tone={b.requestType === "IMMEDIATE" ? "warn" : "info"}>{b.requestType === "IMMEDIATE" ? "Immediate" : "Scheduled"}</Badge>
                </div>
                <span className="muted small">Received {relative(b.createdAt)}</span>
              </div>
              <p>{b.description}</p>
              <div className="meta-grid">
                <span>
                  <Timer size={14} /> {b.scheduledAt ? dateTime(b.scheduledAt) : "As soon as possible"} · {durationLabel(b.durationMinutes)}
                </span>
                <span>
                  <MapPin size={14} /> {b.serviceAddress}, {cityLabel(b.city)}
                </span>
                <span>For {b.recipientName}</span>
              </div>
              <div className="row end wrap">
                <Link className="btn quiet sm" to={`/provider/jobs/${b.id}`}>
                  Details
                </Link>
                <button className="btn danger sm" onClick={() => (action.clear(), setDeclining(b))}>
                  <X size={14} /> Decline
                </button>
                <button className="btn primary sm" onClick={() => (action.clear(), setAccepting(b))}>
                  <Check size={14} /> Accept
                </button>
              </div>
            </Card>
          ))}
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </div>
      </AsyncBlock>
      {accepting && (
        <AcceptDialog
          booking={accepting}
          busy={action.busy}
          error={action.error}
          onClose={() => setAccepting(null)}
          onAccept={async (employeeId) => {
            const ok = !!(await action.run(`/requests/${accepting.id}/accept`, "POST", employeeId ? { employeeId } : {}));
            if (ok) toast("Request accepted.");
            return ok;
          }}
        />
      )}
      {declining && (
        <ConfirmDialog
          title="Decline this request?"
          description="The customer is told you can’t take it and can book someone else."
          danger
          confirmLabel="Decline"
          reason={{ label: "Reason (optional)", maxLength: 500 }}
          busy={action.busy}
          error={action.error}
          onConfirm={async (reason) => {
            const ok = !!(await action.run(`/requests/${declining.id}/reject`, "POST", { reason: reason || undefined }));
            if (ok) toast("Request declined.");
            return ok;
          }}
          onClose={() => setDeclining(null)}
        />
      )}
    </div>
  );
}
