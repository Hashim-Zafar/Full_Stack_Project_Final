import { useState } from "react";
import { Banknote, Percent, Receipt, Wallet } from "lucide-react";
import { qs } from "../../../api/client";
import { useResource } from "../../../hooks/use-resource";
import type { TransactionAnalytics } from "../../../types";
import { Bars, Card, CardHead, Columns, EmptyState, ErrorAlert, PageHeader, Segmented, Skeleton, Stat } from "../../../components/ui";
import { compactMoney, money, plural } from "../../../utils/format";
import { sinceDays } from "../../../utils/range";

type Range = "30" | "90" | "365" | "all";

/** Settled (simulated) payments and the platform’s 5% commission. */
export function TransactionsPage() {
  const [range, setRange] = useState<Range>("365");
  const from = sinceDays(range === "all" ? "all" : Number(range));
  const res = useResource<TransactionAnalytics>("/admin/transaction-analytics" + qs({ from }));
  const t = res.data;
  return (
    <div className="stack-lg">
      <PageHeader
        title="Transactions"
        description="Every settlement splits into provider earnings (95%) and platform commission (5%). No real money moves in this demo."
        actions={
          <Segmented
            label="Period"
            value={range}
            onChange={setRange}
            options={[
              { value: "30", label: "30 days" },
              { value: "90", label: "90 days" },
              { value: "365", label: "12 months" },
              { value: "all", label: "All time" },
            ]}
          />
        }
      />
      <ErrorAlert message={res.error} retry={res.reload} />
      {!t ? (
        <Skeleton rows={3} height={110} />
      ) : (
        <>
          <div className="stats">
            <Stat label="Platform commission" value={money(t.totals.commissionAmount)} icon={Percent} variant="dark" />
            <Stat label="Gross settled" value={money(t.totals.grossAmount)} icon={Banknote} hint={plural(t.totals.settledPayments, "payment")} />
            <Stat label="Paid to providers" value={money(t.totals.providerEarnings)} icon={Wallet} />
            <Stat label="Average ticket" value={money(t.totals.averageTicket)} icon={Receipt} variant="lime" />
          </div>
          <Card>
            <CardHead title="Monthly gross vs. commission" />
            {t.monthly.length ? (
              <div className="split-wide">
                <div className="stack-sm">
                  <span className="eyebrow">Gross</span>
                  <Columns rows={t.monthly.map((m) => ({ label: m.month, value: m.grossAmount }))} format={compactMoney} />
                </div>
                <div className="stack-sm">
                  <span className="eyebrow">Commission (5%)</span>
                  <Columns rows={t.monthly.map((m) => ({ label: m.month, value: m.commissionAmount, accent: true }))} format={compactMoney} />
                </div>
              </div>
            ) : (
              <EmptyState icon={Receipt} title="No settlements in this period">Payments appear here once customers settle completed jobs.</EmptyState>
            )}
          </Card>
          <div className="split-wide">
            <Card>
              <CardHead title="Top providers by earnings" />
              <Bars humanizeLabels={false} format={money} rows={t.topProviders.map((p) => ({ label: `${p.providerName} (${p.settledPayments})`, value: p.providerEarnings }))} />
            </Card>
            <Card>
              <CardHead title="Disputes" />
              <Bars rows={Object.entries(t.disputesByStatus).map(([label, value]) => ({ label, value }))} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
