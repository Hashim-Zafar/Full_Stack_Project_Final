import { Link } from "react-router-dom";
import { useResource } from "../../api/use-resource";
import { useMutation } from "../../api/use-mutation";
import { Card, StatusBadge } from "../../components/ui";
import { Feedback } from "../../components/portal-ui";
import type { Booking, Payment, Dispute, Role } from "../../types/api";
import { money } from "../../utils/format";
export function PortalBookingSummary({
  booking,
  disputes,
  role,
  refresh,
}: {
  booking: Booking;
  disputes: Dispute[];
  role: Role;
  refresh: () => void;
}) {
  const payment = useResource<Payment>(
    ["SETTLED", "DISPUTED"].includes(booking.status)
      ? "/requests/" + booking.id + "/payments"
      : null,
  );
  const m = useMutation(refresh);
  return (
    <>
      <Card>
        <h2>Settlement</h2>
        {payment.data ? (
          <>
            <StatusBadge status={payment.data.status} />
            <div className="row spread">
              <span>Total</span>
              <b>{money(payment.data.totalAmount)}</b>
            </div>
            <div className="row spread">
              <span>Commission</span>
              <b>{money(payment.data.commissionAmount)}</b>
            </div>
            <div className="row spread">
              <span>Provider earnings</span>
              <b>{money(payment.data.providerEarnings)}</b>
            </div>
            <p className="muted">Simulated settlement, not a real payment.</p>
          </>
        ) : (
          <p className="muted">
            {payment.loading ? "Loading…" : "No recorded settlement."}
          </p>
        )}
      </Card>
      {disputes.length > 0 && (
        <Card>
          <h2>Disputes</h2>
          {disputes.map((d) => (
            <div key={d.id} className="stack line">
              <StatusBadge status={d.status} />
              <p>{d.reason}</p>
              {d.resolution && (
                <p>
                  <b>Resolution:</b> {d.resolution}
                </p>
              )}
            </div>
          ))}
          {role === "ADMIN" && (
            <Link to="/admin/bookings">Manage dispute decisions</Link>
          )}
        </Card>
      )}
      {role === "ADMIN" && booking.status === "REQUESTED" && (
        <Card>
          <h2>Administrative actions</h2>
          <Feedback {...m} />
          <button
            className="btn danger"
            disabled={m.busy}
            onClick={() => {
              if (confirm("Expire this pending request?"))
                void m.run("/requests/" + booking.id + "/status", "PATCH", {
                  status: "EXPIRED",
                });
            }}
          >
            Expire request
          </button>
        </Card>
      )}
    </>
  );
}
