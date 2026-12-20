import { Link } from "react-router-dom";
import { ArrowRight, Banknote, Briefcase, CalendarDays, Inbox, PhoneCall, Star, Users } from "lucide-react";
import { qs } from "../../../api/client";
import { useResource } from "../../../hooks/use-resource";
import type { Booking, Page, ProviderAnalytics, ScheduleItem } from "../../../types";
import { Alert, Avatar, Card, CardHead, EmptyState, PageHeader, Stat } from "../../../components/ui";
import { money, relative } from "../../../utils/format";
import { addDays, todayKarachi } from "../../../utils/time";
import { useAuth } from "../../auth/auth-context";
import { businessTitle, useProvider } from "../provider-context";
import { useTeam } from "../shared/use-team";
import { ScheduleItemRow } from "../shared/schedule-item-row";

export function DashboardPage() {
  const { user } = useAuth();
  const { profile, isTeam } = useProvider();
  const analytics = useResource<ProviderAnalytics>("/provider/analytics");
  const incoming = useResource<Page<Booking>>("/requests?status=REQUESTED&limit=4");
  const today = todayKarachi();
  const schedule = useResource<{ items: ScheduleItem[] }>("/providers/me/calendar" + qs({ from: `${today}T00:00:00+05:00`, to: `${addDays(today, 2)}T00:00:00+05:00` }));
  const team = useTeam();
  const a = analytics.data;
  const onCall = team.data.filter((e) => e.status === "ACTIVE" && e.isAvailableNow).length;

  return (
    <div className="stack-lg">
      <PageHeader eyebrow={new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "long", day: "numeric", month: "long" }).format(new Date())} title={`Hello, ${user?.name.split(" ")[0]}`} description={businessTitle(profile, "Your workspace")} />
      {profile.verificationStatus !== "APPROVED" && <Alert kind="warn">Your account is {profile.verificationStatus.toLowerCase()}. You can’t go online until a platform manager approves it.</Alert>}
      {profile.verificationStatus === "APPROVED" && !profile.isOnline && (
        <Alert kind="info">You’re offline, so you won’t receive “right now” requests. Use the switch at the top to go online{isTeam ? " (needs an employee on call)" : ""}.</Alert>
      )}
      {isTeam && !team.loading && team.data.length === 0 && (
        <Alert kind="lime" action={<Link className="btn sm" to="/provider/team">Add employees</Link>}>
          Your team has no employees yet. Team jobs must be assigned to an employee.
        </Alert>
      )}

      <div className="stats">
        <Stat label="Earnings (all time)" value={a ? money(a.settlements.providerEarnings) : "…"} icon={Banknote} variant="dark" hint={a ? `${money(a.settlements.commissionAmount)} platform commission` : undefined} />
        <Stat label="Active jobs" value={a?.activeJobsCount ?? "…"} icon={Briefcase} hint={a ? `${a.completedJobs} completed in total` : undefined} />
        <Stat label="New requests" value={incoming.data?.total ?? "…"} icon={Inbox} variant={incoming.data?.total ? "lime" : undefined} />
        {isTeam ? (
          <Stat label="On call now" value={team.loading ? "…" : `${onCall}/${team.data.filter((e) => e.status === "ACTIVE").length}`} icon={PhoneCall} hint="active employees" />
        ) : (
          <Stat label="Rating" value={a?.averageRating != null ? a.averageRating.toFixed(1) : "—"} icon={Star} hint={a ? `${a.reviewCount} reviews` : undefined} />
        )}
      </div>

      <div className="split-wide">
        <Card flush>
          <div className="card-section">
            <CardHead title="Needs your response" icon={<Inbox size={20} />} action={<Link className="btn quiet sm" to="/provider/requests">All requests <ArrowRight size={14} /></Link>} />
          </div>
          {incoming.data?.items.length ? (
            <div className="list">
              {incoming.data.items.map((b) => (
                <Link key={b.id} className="list-row" to={`/provider/jobs/${b.id}`}>
                  <div className="grow">
                    <strong>{b.service?.name}</strong>
                    <div className="meta">
                      <span>{b.requestType === "IMMEDIATE" ? "Immediate" : "Scheduled"}</span>
                      <span>{relative(b.createdAt)}</span>
                      <span>For {b.recipientName}</span>
                    </div>
                  </div>
                  <ArrowRight size={16} className="muted" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title={incoming.loading ? "Loading…" : "All caught up"}>{incoming.error || "No requests are waiting."}</EmptyState>
          )}
        </Card>
        <Card flush>
          <div className="card-section">
            <CardHead title="Today & tomorrow" icon={<CalendarDays size={20} />} action={<Link className="btn quiet sm" to="/provider/calendar">Calendar <ArrowRight size={14} /></Link>} />
          </div>
          {schedule.data?.items.length ? (
            <div className="list">
              {schedule.data.items.slice(0, 6).map((i) => (
                <ScheduleItemRow key={i.requestId} item={i} showEmployee={isTeam} />
              ))}
            </div>
          ) : (
            <EmptyState title={schedule.loading ? "Loading…" : "Nothing booked"}>{schedule.error || "Your next two days are free."}</EmptyState>
          )}
        </Card>
      </div>

      {isTeam && a && a.perEmployee.length > 0 && (
        <Card>
          <CardHead title="Team at a glance" icon={<Users size={20} />} action={<Link className="btn quiet sm" to="/provider/team">Manage team <ArrowRight size={14} /></Link>} />
          <div className="team-strip">
            {a.perEmployee.map((e) => {
              const live = team.data.find((t) => t.id === e.employeeId);
              return (
                <Link key={e.employeeId} to={`/provider/team/${e.employeeId}`} className={"team-chip" + (e.status === "INACTIVE" ? " off" : "")}>
                  <Avatar name={e.name} size="sm" lime={!!live?.isAvailableNow} />
                  <div className="grow">
                    <strong className="small truncate">{e.name}</strong>
                    <div className="tiny muted">
                      {e.activeJobs} active · {e.completedJobs} done{live?.isAvailableNow ? " · on call" : ""}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
