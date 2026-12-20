import type { Payment } from "../../types";
import { Card, CardHead, ToneBadge } from "../../components/ui";
import { dateTime, money } from "../../utils/format";

export function PaymentSummary({ payment }: { payment: Payment }) {
  return (
    <Card>
      <CardHead title="Payment" action={<ToneBadge value={payment.status} />} />
      <div className="line">
        <span>Total paid</span>
        <strong className="num">{money(payment.totalAmount)}</strong>
      </div>
      <div className="line">
        <span>Platform commission (5%)</span>
        <span className="num">{money(payment.commissionAmount)}</span>
      </div>
      <div className="line">
        <span>Provider earnings</span>
        <span className="num">{money(payment.providerEarnings)}</span>
      </div>
      <p className="muted tiny" style={{ marginTop: 8 }}>
        Simulated settlement{payment.settledAt ? ` · ${dateTime(payment.settledAt)}` : ""}. No real money moved.
      </p>
    </Card>
  );
}
