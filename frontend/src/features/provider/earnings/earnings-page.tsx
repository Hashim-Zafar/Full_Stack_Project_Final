import { useState } from "react";
import { Banknote, Briefcase, CheckCircle2, Percent, Star, Users } from "lucide-react";
import { qs } from "../../../api/client";
import { useResource } from "../../../hooks/use-resource";
import type { ProviderAnalytics } from "../../../types";
import { Bars, Card, CardHead, ErrorAlert, PageHeader, Segmented, Skeleton, Stat } from "../../../components/ui";
import { money } from "../../../utils/format";
import { sinceDays } from "../../../utils/range";
import { useProvider } from "../provider-context";

type Range = "30" | "90" | "365" | "all";

/** Real settled earnings, the 5% platform commission and workload. */
export function EarningsPage() {
  const { isTeam } = useProvider();
  const [range, setRange] = useState<Range>("90");
  const res = useResource<ProviderAnalytics>("/provider/analytics" + qs({ from: sinceDays(range === "all" ? "all" : Number(range)) }));
  const a = res.data;
  return (
    <div className="stack-lg">
      <PageHeader
        title="Earnings & analytics"
        description="Calculated from settled (simulated) payments. The platform keeps a 5% commission on each settlement."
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
      {!a ? (
        <Skeleton rows={3} height={110} />
      ) : (
        <>
          <div className="stats">
            <Stat label="Your earnings" value={money(a.settlements.providerEarnings)} icon={Banknote} variant="dark" hint={`${a.settlements.settledPayments} settled payment${a.settlements.settledPayments === 1 ? "" : "s"}`} />
            <Stat label="Customer payments" value={money(a.settlements.grossAmount)} icon={CheckCircle2} />
            <Stat label="Platform commission" value={money(a.settlements.commissionAmount)} icon={Percent} hint="5% of each settlement" />
            <Stat label="Rating" value={a.averageRating !== null ? a.averageRating.toFixed(1) : "—"} icon={Star} hint={`${a.reviewCount} review${a.reviewCount === 1 ? "" : "s"}`} variant="lime" />
          </div>
          <div className="split-wide">
            <Card>
              <CardHead title="Requests by status" description={`${a.totalRequests} request${a.totalRequests === 1 ? "" : "s"} in this period · ${a.completedJobs} completed`} />
              <Bars rows={Object.entries(a.requestsByStatus).map(([label, value]) => ({ label, value }))} />
            </Card>
            <Card>
              <CardHead title="Where the money goes" />
              <div className="money-split">
                <div style={{ flex: Math.max(a.settlements.providerEarnings, 1) }} className="ms-earn" />
                <div style={{ flex: Math.max(a.settlements.commissionAmount, a.settlements.grossAmount ? 1 : 0) }} className="ms-fee" />
              </div>
              <div className="line">
                <span>
                  <span className="legend ms-earn" /> You keep (95%)
                </span>
                <b className="num">{money(a.settlements.providerEarnings)}</b>
              </div>
              <div className="line">
                <span>
                  <span className="legend ms-fee" /> Platform commission (5%)
                </span>
                <b className="num">{money(a.settlements.commissionAmount)}</b>
              </div>
              <div className="line">
                <span>Active jobs right now</span>
                <b className="num">{a.activeJobsCount}</b>
              </div>
            </Card>
          </div>
          {isTeam && (
            <Card>
              <CardHead title="Team workload" description={`${a.activeEmployeeCount} of ${a.employeeCount} employees active. Income is not split per employee.`} icon={<Users size={20} />} />
              <div className="split-wide">
                <div className="stack-sm">
                  <span className="eyebrow">Active jobs</span>
                  <Bars humanizeLabels={false} rows={a.perEmployee.map((e) => ({ label: e.name, value: e.activeJobs }))} />
                </div>
                <div className="stack-sm">
                  <span className="eyebrow">Completed in period</span>
                  <Bars lime humanizeLabels={false} rows={a.perEmployee.map((e) => ({ label: e.name, value: e.completedJobs }))} />
                </div>
              </div>
            </Card>
          )}
          {!isTeam && (
            <Card variant="soft">
              <div className="row">
                <Briefcase size={18} />
                <span className="small">Independent providers take one job at a time. Upgrade to a team in Business settings to run jobs in parallel.</span>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
