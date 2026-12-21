import { useState } from "react";
import { Link } from "react-router-dom";
import { Gavel } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import { useAction } from "../../../hooks/use-action";
import type { Dispute, DisputeStatus } from "../../../types";
import { ActionFeedback, AsyncBlock, Card, EmptyState, Field, Modal, PageHeader, Pager, Segmented, Tabs, ToneBadge, useToast } from "../../../components/ui";
import { dateTime, shortId } from "../../../utils/format";

/** Customer–provider disputes. Decisions are recorded; no real refunds happen. */
export function DisputesPage() {
  const list = usePaged<Dispute, { status?: DisputeStatus }>("/admin/disputes", { status: "OPEN" }, 15);
  const toast = useToast();
  const action = useAction({ onSuccess: list.reload, onConflict: list.reload });
  const [deciding, setDeciding] = useState<Dispute | null>(null);
  const [outcome, setOutcome] = useState<"RESOLVED" | "REJECTED">("RESOLVED");
  const [resolution, setResolution] = useState("");
  const [touched, setTouched] = useState(false);

  return (
    <div className="stack-lg">
      <PageHeader title="Disputes" description="Read both sides in the booking conversation, then record a decision. The booking leaves the disputed state accordingly." />
      <Tabs
        label="Dispute status"
        value={list.filters.status ?? "ALL"}
        onChange={(v) => list.setFilter("status", v === "ALL" ? undefined : (v as DisputeStatus))}
        tabs={[
          { value: "OPEN", label: "Open" },
          { value: "RESOLVED", label: "Resolved" },
          { value: "REJECTED", label: "Rejected" },
          { value: "ALL", label: "All" },
        ]}
      />
      <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<Card><EmptyState icon={Gavel} title="No disputes here">Disputes raised by customers or providers appear here.</EmptyState></Card>}>
        <div className="stack">
          {list.items.map((d) => (
            <Card key={d.id}>
              <div className="row spread wrap">
                <div className="row wrap">
                  <ToneBadge value={d.status} />
                  {d.createdAt && <span className="muted small">{dateTime(d.createdAt)}</span>}
                </div>
                {d.requestId && (
                  <Link className="btn quiet sm" to={`/admin/bookings/${d.requestId}`}>
                    Booking {shortId(d.requestId)}
                  </Link>
                )}
              </div>
              <p style={{ margin: "12px 0" }}>{d.reason}</p>
              {d.resolution && (
                <p className="small soft-box">
                  <b>Decision:</b> {d.resolution}
                </p>
              )}
              {d.status === "OPEN" && (
                <div className="row end">
                  <button className="btn primary sm" onClick={() => (action.clear(), setOutcome("RESOLVED"), setTouched(false), setResolution(""), setDeciding(d))}>
                    <Gavel size={14} /> Record decision
                  </button>
                </div>
              )}
            </Card>
          ))}
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </div>
      </AsyncBlock>
      {deciding && (
        <Modal title="Record a decision" description="Both parties can see the decision on the booking." onClose={() => setDeciding(null)}>
          <form
            className="stack"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              setTouched(true);
              if (resolution.trim().length < 5) return;
              if (await action.run(`/admin/disputes/${deciding.id}`, "PATCH", { status: outcome, resolution: resolution.trim() })) {
                toast("Decision recorded.");
                setDeciding(null);
              }
            }}
          >
            <Segmented
              label="Outcome"
              value={outcome}
              onChange={setOutcome}
              options={[
                { value: "RESOLVED", label: "Uphold / resolve" },
                { value: "REJECTED", label: "Reject dispute" },
              ]}
            />
            <Field label="Decision" error={touched && resolution.trim().length < 5 ? "Enter at least 5 characters." : undefined} hint="At least 5 characters. Explain what was decided.">
              <textarea required minLength={5} maxLength={2000} value={resolution} onChange={(e) => setResolution(e.target.value)} />
            </Field>
            <ActionFeedback error={action.error} />
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setDeciding(null)}>
                Cancel
              </button>
              <button className="btn primary" disabled={action.busy}>
                {action.busy ? "Saving…" : "Save decision"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
