import { Link } from "react-router-dom";
import { useResource } from "../../api/use-resource";
import {
  Bars,
  Metrics,
  PortalHeading,
  ResourceState,
} from "../../components/portal-ui";
import type { AdminDashboard as Dashboard } from "../../types/portal";
import { money } from "../../utils/format";
export function AdminDashboard() {
  const stats = useResource<Dashboard>("/admin/dashboard");
  const s = stats.data;
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Platform overview"
        description="Live database totals for the Haazir demonstration."
        action={
          <button className="btn ghost" onClick={stats.reload}>
            Refresh
          </button>
        }
      />
      <ResourceState {...stats} retry={stats.reload} />
      {s && (
        <>
          <Metrics
            items={[
              {
                name: "Platform commission",
                value: money(s.commission),
                accent: true,
              },
              { name: "Total requests", value: s.totalRequests },
              { name: "Active customers", value: s.customers },
              { name: "Provider accounts", value: s.providerAccounts },
            ]}
          />
          <Metrics
            items={[
              { name: "Approved providers", value: s.approvedProviders },
              {
                name: "Pending approval",
                value: (
                  <Link to="/admin/verification">{s.pendingProviders}</Link>
                ),
              },
              { name: "Online providers", value: s.onlineProviders },
              {
                name: "Completion rate",
                value: s.completionRate === null ? "—" : s.completionRate + "%",
              },
            ]}
          />
          <Metrics
            items={[
              {
                name: "Settled transaction value",
                value: money(s.settledGross),
              },
              { name: "Provider earnings", value: money(s.providerEarnings) },
              {
                name: "Average response",
                value:
                  s.averageResponseMinutes === null
                    ? "—"
                    : s.averageResponseMinutes + " min",
              },
            ]}
          />
          <div className="grid2">
            <Bars
              title="Monthly commission"
              rows={s.monthly.map((m) => ({
                label: m.month,
                value: m.commission,
              }))}
              format={money}
            />
            <Bars
              title="Monthly transaction value"
              rows={s.monthly.map((m) => ({ label: m.month, value: m.gross }))}
              format={money}
            />
            <Bars
              title="Demand by service"
              rows={s.popularServices.map((p) => ({
                label: p.name,
                value: p.count,
              }))}
            />
            <Bars
              title="Demand by city"
              rows={Object.entries(s.cityDemand).map(([label, value]) => ({
                label,
                value,
              }))}
            />
            <Bars
              title="Booking status distribution"
              rows={Object.entries(s.requestCounts).map(([label, value]) => ({
                label,
                value,
              }))}
            />
          </div>
        </>
      )}
    </main>
  );
}
