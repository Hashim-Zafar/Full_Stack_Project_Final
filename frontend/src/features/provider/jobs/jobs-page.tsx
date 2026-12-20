import { useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, ChevronRight } from "lucide-react";
import { qs } from "../../../api/client";
import { useResource } from "../../../hooks/use-resource";
import { usePaged } from "../../../hooks/use-paged";
import type { Booking, ScheduleItem } from "../../../types";
import { AsyncBlock, Card, EmptyState, PageHeader, Pager, StatusBadge, Tabs } from "../../../components/ui";
import { dateTime, shortId } from "../../../utils/format";
import { useProvider } from "../provider-context";
import { EmployeeFilter } from "../shared/employee-filter";
import { ScheduleItemRow } from "../shared/schedule-item-row";
import { employeeName } from "../../requests/booking-helpers";

type Tab = "active" | "upcoming" | "COMPLETED" | "SETTLED" | "history";

export function JobsPage() {
  const { isTeam } = useProvider();
  const [tab, setTab] = useState<Tab>("active");
  const [employeeId, setEmployeeId] = useState("");
  const active = useResource<{ items: ScheduleItem[] }>("/providers/me/active-jobs" + qs({ employeeId }));
  const now = Date.now();
  const all = active.data?.items ?? [];
  const upcoming = all.filter((i) => i.status === "ACCEPTED" && new Date(i.start).getTime() > now);
  const running = all.filter((i) => !upcoming.includes(i));
  const shown = tab === "upcoming" ? upcoming : running;
  const historyTab = tab === "COMPLETED" || tab === "SETTLED" || tab === "history";

  return (
    <div className="stack-lg">
      <PageHeader title="Jobs" description="Accepted work, what’s coming up and your completed history." actions={isTeam && <EmployeeFilter value={employeeId} onChange={setEmployeeId} />} />
      <Tabs
        label="Job filter"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "active", label: "In progress", count: running.length },
          { value: "upcoming", label: "Upcoming", count: upcoming.length },
          { value: "COMPLETED", label: "Awaiting payment" },
          { value: "SETTLED", label: "Completed" },
          { value: "history", label: "All history" },
        ]}
      />
      {historyTab ? (
        <HistoryList key={tab + employeeId} status={tab === "history" ? undefined : tab} employeeId={employeeId} showEmployee={isTeam} />
      ) : (
        <Card flush>
          <AsyncBlock
            loading={active.loading}
            error={active.error}
            retry={active.reload}
            hasData={shown.length > 0}
            empty={<EmptyState icon={Briefcase} title={tab === "upcoming" ? "Nothing scheduled ahead" : "No jobs in progress"}>Accepted jobs show up here.</EmptyState>}
          >
            <div className="list">
              {shown.map((i) => (
                <ScheduleItemRow key={i.requestId} item={i} showEmployee={isTeam} />
              ))}
            </div>
          </AsyncBlock>
        </Card>
      )}
    </div>
  );
}

function HistoryList({ status, employeeId, showEmployee }: { status?: string; employeeId: string; showEmployee: boolean }) {
  const list = usePaged<Booking, { status?: string; employeeId?: string }>("/requests", { status, employeeId: employeeId || undefined }, 15);
  return (
    <Card flush>
      <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={Briefcase} title="No jobs here yet" />}>
        <div className="list">
          {list.items.map((b) => {
            const staff = employeeName(b.assignedEmployee);
            return (
              <Link key={b.id} className="list-row" to={`/provider/jobs/${b.id}`}>
                <div className="grow">
                  <strong>{b.service?.name}</strong>
                  <div className="meta">
                    <span className="mono">{shortId(b.id)}</span>
                    <span>{b.scheduledAt ? dateTime(b.scheduledAt) : dateTime(b.createdAt)}</span>
                    <span>For {b.recipientName}</span>
                    {showEmployee && staff && <span>· {staff}</span>}
                  </div>
                </div>
                <StatusBadge status={b.status} />
                <ChevronRight size={18} className="muted hide-mobile" />
              </Link>
            );
          })}
        </div>
        <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      </AsyncBlock>
    </Card>
  );
}
