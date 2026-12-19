import { Link } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { useResource } from "../../api/use-resource";
import { useMutation } from "../../api/use-mutation";
import { Card, StatusBadge } from "../../components/ui";
import {
  Bars,
  Feedback,
  Metrics,
  PortalHeading,
  ResourceState,
} from "../../components/portal-ui";
import type { ProviderAnalytics, ProviderProfile } from "../../types/portal";
import type { Booking, Page } from "../../types/api";
import { date, money } from "../../utils/format";
import { MonthlyEarnings } from "./monthly-earnings";
export function ProviderDashboard() {
  const { user } = useAuth(),
    profile = useResource<ProviderProfile>("/providers/me"),
    stats = useResource<ProviderAnalytics>("/provider/analytics"),
    jobs = useResource<Page<Booking>>("/requests?limit=5&status=REQUESTED"),
    mutation = useMutation(profile.reload);
  const p = profile.data,
    s = stats.data;
  return (
    <main className="portal-page stack">
      <PortalHeading
        title={"Hello, " + user?.name.split(" ")[0]}
        description="Manage your availability, jobs and earnings."
        action={
          p && (
            <button
              className={"btn " + (p.isOnline ? "ghost" : "lime")}
              disabled={
                mutation.busy ||
                (!p.isOnline && p.verificationStatus !== "APPROVED")
              }
              onClick={() =>
                mutation.run("/providers/me/availability-status", "PATCH", {
                  isOnline: !p.isOnline,
                })
              }
            >
              {p.isOnline ? "● Online · Go offline" : "Go online"}
            </button>
          )
        }
      />
      <Feedback {...mutation} />
      <ResourceState {...profile} retry={profile.reload} />
      {p && (
        <Card>
          <div className="row spread wrap">
            <div>
              <h2>Verification status</h2>
              <p className="muted">
                {p.verificationNote ||
                  (p.verificationStatus === "APPROVED"
                    ? "Your profile is approved."
                    : "Complete your profile and submit a demo document.")}
              </p>
            </div>
            <StatusBadge status={p.verificationStatus} />
            <Link className="btn ghost" to="/provider/profile">
              View profile
            </Link>
          </div>
        </Card>
      )}
      <ResourceState {...stats} retry={stats.reload} />
      {s && (
        <>
          <Metrics
            items={[
              {
                name: "Net earnings",
                value: money(s.settlements.providerEarnings),
                accent: true,
              },
              {
                name: "Incoming requests",
                value: s.requestsByStatus.REQUESTED || 0,
              },
              { name: "Completed jobs", value: s.completedJobs },
              {
                name: "Customer rating",
                value:
                  s.averageRating === null
                    ? "Not rated"
                    : s.averageRating + " / 5",
              },
            ]}
          />
          <div className="grid2">
            <MonthlyEarnings />
            <Bars
              title="Jobs by status"
              rows={Object.entries(s.requestsByStatus).map(
                ([label, value]) => ({ label, value }),
              )}
            />
          </div>
          <Metrics
            items={[
              {
                name: "Total transaction value",
                value: money(s.settlements.grossAmount),
              },
              {
                name: "Platform commission",
                value: money(s.settlements.commissionAmount),
              },
              { name: "Reviews", value: s.reviewCount },
              { name: "Total jobs", value: s.totalRequests },
            ]}
          />
        </>
      )}
      <Card>
        <div className="row spread">
          <h2>Incoming requests</h2>
          <Link to="/provider/jobs">All jobs →</Link>
        </div>
        <ResourceState {...jobs} retry={jobs.reload} />
        {jobs.data?.items.map((b) => (
          <div className="line row spread wrap" key={b.id}>
            <div>
              <b>{b.service?.name}</b>
              <p className="muted">
                {b.recipientName} · {date(b.scheduledAt)}
              </p>
            </div>
            <Link className="btn lime" to={"/provider/jobs/" + b.id}>
              Open request
            </Link>
          </div>
        ))}
        {jobs.data?.items.length === 0 && (
          <p className="muted">No new requests.</p>
        )}
      </Card>
    </main>
  );
}
