import { useState } from "react";
import { Check, FileText, X } from "lucide-react";
import type { Quotation } from "../../types";
import { Card, CardHead, ConfirmDialog, ToneBadge } from "../../components/ui";
import { money } from "../../utils/format";

/** Quotation history. Customers decide on the pending version while the booking awaits a quote. */
export function QuotationsPanel({
  quotes,
  canDecide,
  busy,
  error,
  decide,
}: {
  quotes: Quotation[];
  canDecide: boolean;
  busy: boolean;
  error: string;
  decide: (id: string, action: "approve" | "reject", reason?: string) => Promise<boolean>;
}) {
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [approving, setApproving] = useState<string | null>(null);
  const sorted = [...quotes].sort((a, b) => b.version - a.version);

  if (!quotes.length)
    return (
      <Card>
        <CardHead title="Quotation" icon={<FileText size={20} />} />
        <p className="muted small">After inspecting, the provider sends an itemised quotation. Work only begins once it is approved.</p>
      </Card>
    );

  return (
    <Card>
      <CardHead title="Quotations" description="Itemised prices. Approved quotes become the amount you pay." />
      <div className="stack">
        {sorted.map((q) => (
          <div key={q.id} className={"quote" + (q.status === "PENDING" ? " pending" : "")}>
            <div className="row spread">
              <strong>Version {q.version}</strong>
              <ToneBadge value={q.status} />
            </div>
            <div className="stack-sm" style={{ gap: 0 }}>
              {q.items.map((i) => (
                <div className="line" key={i.id}>
                  <span>
                    {i.description} <span className="muted small">× {i.quantity}</span>
                  </span>
                  <span className="num">{money(i.unitPrice * i.quantity)}</span>
                </div>
              ))}
            </div>
            {q.note && <p className="muted small">Note: {q.note}</p>}
            <div className="row spread quote-total">
              <span>Total</span>
              <strong className="num">{money(q.totalAmount)}</strong>
            </div>
            {canDecide && q.status === "PENDING" && (
              <div className="row end wrap">
                <button className="btn danger sm" disabled={busy} onClick={() => setRejecting(q.id)}>
                  <X size={14} /> Reject
                </button>
                <button className="btn primary sm" disabled={busy} onClick={() => setApproving(q.id)}>
                  <Check size={14} /> Approve {money(q.totalAmount)}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {approving && (
        <ConfirmDialog
          title="Approve quotation?"
          description="The provider can start the work at this price. Payment is collected (simulated) after completion."
          confirmLabel="Approve"
          busy={busy}
          error={error}
          onConfirm={() => decide(approving, "approve")}
          onClose={() => setApproving(null)}
        />
      )}
      {rejecting && (
        <ConfirmDialog
          title="Reject quotation?"
          description="The provider may send a revised quotation."
          confirmLabel="Reject quotation"
          danger
          reason={{ label: "Reason (optional)", maxLength: 500, placeholder: "e.g. Price is higher than expected" }}
          busy={busy}
          error={error}
          onConfirm={(reason) => decide(rejecting, "reject", reason || undefined)}
          onClose={() => setRejecting(null)}
        />
      )}
    </Card>
  );
}
