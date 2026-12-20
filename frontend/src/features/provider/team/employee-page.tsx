import { useParams } from "react-router-dom";
import { CalendarDays, PhoneCall } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import type { EmployeeDetail } from "../../../types";
import { Avatar, Badge, Card, CardHead, EmptyState, ErrorAlert, PageHeader, Skeleton } from "../../../components/ui";
import { HoursSummary } from "../../../components/schedule/hours-summary";
import { useOfferings } from "../shared/use-offerings";
import { ScheduleItemRow } from "../shared/schedule-item-row";
import { DetailsCard, HoursCard, SkillsCard, StatusCard } from "./employee-cards";
import { TimeOffCard } from "./time-off-card";

/** One employee: availability, skills, weekly hours, time off and upcoming jobs. */
export function EmployeePage() {
  const { id = "" } = useParams();
  const path = `/providers/me/employees/${id}`;
  const res = useResource<EmployeeDetail>(path);
  const offerings = useOfferings();
  const e = res.data;
  if (!e) return res.loading ? <Skeleton rows={4} height={120} /> : <ErrorAlert message={res.error || "Employee not found."} retry={res.reload} />;
  const onSaved = (saved?: EmployeeDetail) => (saved ? res.setData(saved) : res.reload());

  return (
    <div className="stack-lg">
      <PageHeader back={{ to: "/provider/team", label: "Team" }} />
      <section className="profile-hero on-dark">
        <Avatar name={e.name} size="lg" lime />
        <div className="grow stack-sm">
          <div className="row wrap">
            <Badge tone={e.status === "ACTIVE" ? "success" : "neutral"}>{e.status === "ACTIVE" ? "Active" : "Inactive"}</Badge>
            {e.isAvailableNow && (
              <Badge tone="lime">
                <PhoneCall size={11} /> On call
              </Badge>
            )}
          </div>
          <h1>{e.name}</h1>
          <span className="muted small">
            {e.services.map((s) => s.name).join(" · ") || "No skills"} · {e.activeJobCount} active job{e.activeJobCount === 1 ? "" : "s"}
          </span>
        </div>
      </section>
      <div className="split">
        <div className="stack">
          <Card flush>
            <div className="card-section">
              <CardHead title="Upcoming jobs" icon={<CalendarDays size={20} />} />
            </div>
            {e.upcomingJobs.length ? (
              <div className="list">
                {e.upcomingJobs.map((j) => (
                  <ScheduleItemRow key={j.requestId} item={j} showEmployee={false} />
                ))}
              </div>
            ) : (
              <EmptyState title="No assigned jobs">Accept requests and assign them to {e.name.split(" ")[0]}.</EmptyState>
            )}
          </Card>
          <HoursCard employee={e} path={path} onSaved={onSaved} />
          <TimeOffCard path={path} items={e.timeOff} onChanged={res.reload} />
        </div>
        <aside className="stack">
          <StatusCard employee={e} path={path} onSaved={onSaved} />
          <SkillsCard employee={e} path={path} onSaved={onSaved} offerings={offerings.data} />
          <DetailsCard employee={e} path={path} onSaved={onSaved} />
          <Card variant="soft">
            <CardHead title="Current hours" />
            <HoursSummary slots={e.workingHours} />
          </Card>
        </aside>
      </div>
    </div>
  );
}
