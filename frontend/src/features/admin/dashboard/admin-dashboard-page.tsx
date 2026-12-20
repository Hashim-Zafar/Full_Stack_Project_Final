import { Link } from "react-router-dom";
import { Activity, ArrowRight, BadgeCheck, CheckCircle2, Clock3, Users, Wifi } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import type { AdminDashboard } from "../../../types";
import { Bars, Card, CardHead, Columns, ErrorAlert, PageHeader, Skeleton, Stat } from "../../../components/ui";
import { compactMoney, money } from "../../../utils/format";
import { cityLabel } from "../../../constants/places";
import { STATUS_META } from "../../../constants/status";
import type { BookingStatus } from "../../../types";
import { AttentionPanel } from "./attention-panel";

export function AdminDashboardPage() {
  const res = useResource<AdminDashboard>("/admin/dashboard");
  const d = res.data;
  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "long", day: "numeric", month: "long" }).format(new Date())}
        title="Platform overview"
        description="Live figures from the marketplace database. Money is settled (simulated) payments."
      />
      <ErrorAlert message={res.error} retry={res.reload} />
      {!d ? (
        <Skeleton rows={4} height={110} />
      ) : (
        <>
          <section className="money-band on-dark">
            <div className="money-main">
              <span className="eyebrow">Platform commission · all time</span>
              <strong>{money(d.commission)}</strong>
              <span className="muted small">5% of {money(d.settledGross)} settled between customers and providers</span>
              <div className="money-split-row">
                <div>
                  <span>Gross settled</span>
                  <b className="num">{money(d.settledGross)}</b>
                </div>
                <div>
                  <span>Paid to providers</span>
                  <b className="num">{money(d.providerEarnings)}</b>
                </div>
                <div>
                  <span>Commission</span>
                  <b className="num lime-text">{money(d.commission)}</b>
                </div>
              </div>
            </div>
            <div className="money-chart">
              <div className="row spread">
                <span className="eyebrow">Monthly commission</span>
                <Link to="/admin/transactions" className="row small strong" style={{ gap: 4, color: "var(--lime)", textDecoration: "none" }}>
                  Transactions <ArrowRight size={14} />
                </Link>
              </div>
              <Columns rows={d.monthly.slice(-8).map((m) => ({ label: m.month.slice(2), value: m.commission, accent: true }))} format={compactMoney} />
            </div>
          </section>

          <div className="stats six">
            <Stat label="Bookings" value={d.totalRequests} icon={Activity} tone="info" />
            <Stat label="Completion rate" value={d.completionRate === null ? "—" : `${Math.round(d.completionRate)}%`} icon={CheckCircle2} tone="success" hint="Completed or settled" />
            <Stat label="Avg. response" value={d.averageResponseMinutes !== null ? `${Math.round(d.averageResponseMinutes)} min` : "—"} icon={Clock3} tone="warn" hint="Request → acceptance" />
            <Stat label="Customers" value={d.customers} icon={Users} tone="neutral" />
            <Stat label="Approved providers" value={`${d.approvedProviders}/${d.providerAccounts}`} icon={BadgeCheck} tone="lime" />
            <Stat label="Online now" value={d.onlineProviders} icon={Wifi} variant="lime" />
          </div>

          <div className="admin-grid">
            <Card>
              <CardHead title="Bookings by status" description={`${d.totalRequests} in total`} />
              <Bars humanizeLabels={false} rows={Object.entries(d.requestCounts).filter(([, v]) => v > 0).map(([s, value]) => ({ label: STATUS_META[s as BookingStatus]?.label ?? s, value }))} />
            </Card>
            <AttentionPanel pendingApplications={d.pendingApplications} pendingProviders={d.pendingProviders} />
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
