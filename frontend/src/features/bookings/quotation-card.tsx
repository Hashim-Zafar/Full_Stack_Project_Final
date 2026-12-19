import type { Quotation } from "../../types/api";
import { Card, StatusBadge } from "../../components/ui";
import { money } from "../../utils/format";
export function QuotationCard({
  quote: q,
  decision,
  busy,
}: {
  quote: Quotation;
  decision?: (id: string, action: "approve" | "reject") => void;
  busy: boolean;
}) {
  return (
    <Card className={q.status === "PENDING" ? "outlined" : ""}>
      <div className="row spread">
        <h2>
          Quotation v{q.version}
          {q.version > 1 ? " · revision" : ""}
        </h2>
        <StatusBadge status={q.status} />
      </div>
      {q.note && <p>{q.note}</p>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {q.items.map((i) => (
              <tr key={i.id}>
                <td>{i.description}</td>
                <td>{i.quantity}</td>
                <td>{money(i.unitPrice)}</td>
                <td>{money(i.quantity * i.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="soft row spread">
        <b>Total</b>
        <strong>{money(q.totalAmount)}</strong>
      </div>
      {q.status === "PENDING" && decision && (
        <div className="row wrap">
          <button
            disabled={busy}
            className="btn ghost"
            onClick={() => decision(q.id, "reject")}
          >
            Reject quotation
          </button>
          <button
            disabled={busy}
            className="btn lime"
            onClick={() => decision(q.id, "approve")}
          >
            Approve quotation
          </button>
        </div>
      )}
    </Card>
  );
}
