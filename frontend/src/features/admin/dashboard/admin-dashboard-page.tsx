import { Link } from "react-router-dom";
import { Activity, ArrowRight, BadgeCheck, Banknote, Clock3, FileCheck2, Percent, Users, Wifi } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import type { AdminDashboard } from "../../../types";
import { Alert, Bars, Card, CardHead, Columns, ErrorAlert, PageHeader, Skeleton, Stat } from "../../../components/ui";
import { compactMoney, money, percent } from "../../../utils/format";
import { cityLabel } from "../../../constants/places";

export function AdminDashboardPage() {
  const res = useResource<AdminDashboard>("/admin/dashboard");
  const d = res.data;
  return (
    <div className="stack-lg">
      <PageHeader title="Platform overview" description="Live figures from the marketplace database. Amounts are settled (simulated) payments." />
      <ErrorAlert message={res.error} retry={res.reload} />
      {!d ? (
        <Skeleton rows={4} height={110} />
      ) : (
        <>
          {d.pendingApplications > 0 && (
            <Alert kind="lime" action={<Link className="btn sm" to="/admin/applications">Review now</Link>}>
              {d.pendingApplications} provider application{d.pendingApplications > 1 ? "s are" : " is"} waiting for review.
            </Alert>
          )}
          <div className="stats">
            <Stat label="Platform commission" value={money(d.commission)} icon={Percent} variant="dark" hint={`5% of ${money(d.settledGross)} settled`} />
            <Stat label="Provider earnings paid" value={money(d.providerEarnings)} icon={Banknote} />
            <Stat label="Total bookings" value={d.totalRequests} icon={Activity} hint={`Completion rate ${percent(d.completionRate)}`} />
            <Stat label="Avg. response" value={d.averageResponseMinutes !== null ? `${Math.round(d.averageResponseMinutes)} min` : "—"} icon={Clock3} hint="Request to acceptance" />
          </div>
          <div className="stats">
            <Stat label="Customers" value={d.customers} icon={Users} />
            <Stat label="Approved providers" value={`${d.approvedProviders}/${d.providerAccounts}`} icon={BadgeCheck} hint={`${d.pendingProviders} pending verification`} />
            <Stat label="Online now" value={d.onlineProviders} icon={Wifi} variant="lime" />
            <Stat label="Pending applications" value={d.pendingApplications} icon={FileCheck2} />
          </div>
          <div className="split-wide">
            <Card>
              <CardHead title="Monthly commission" description="Settled gross per month and the 5% the platform kept." action={<Link className="btn quiet sm" to="/admin/transactions">Transactions <ArrowRight size={14} /></Link>} />
              <Columns rows={d.monthly.map((m) => ({ label: m.month, value: m.commission, accent: true }))} format={compactMoney} />
            </Card>
            <Card>
              <CardHead title="Bookings by status" />
              <Bars rows={Object.entries(d.requestCounts).filter(([, v]) => v > 0).map(([label, value]) => ({ label, value }))} />
            </Card>
          </div>
          <div className="split-wide">
            <Card>
              <CardHead title="Demand by city" />
              <Bars lime humanizeLabels={false} rows={Object.entries(d.cityDemand).map(([c, value]) => ({ label: cityLabel(c as never), value }))} />
            </Card>
            <Card>
              <CardHead title="Popular services" />
              <Bars humanizeLabels={false} rows={d.popularServices.map((s) => ({ label: s.name, value: s.count }))} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
