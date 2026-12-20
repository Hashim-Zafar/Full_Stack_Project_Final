import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { qs } from "../../../api/client";
import { useResource } from "../../../hooks/use-resource";
import type { ScheduleItem } from "../../../types";
import { ErrorAlert, PageHeader, Skeleton, StatusBadge } from "../../../components/ui";
import { STATUS_META } from "../../../constants/status";
import { dayLabel, timeOnly } from "../../../utils/format";
import { addDays, dayStart, karachiDay, todayKarachi, weekStart } from "../../../utils/time";
import { useProvider } from "../provider-context";
import { EmployeeFilter } from "../shared/employee-filter";

/** Week view of booked work (Pakistan time), optionally per employee. */
export function CalendarPage() {
  const { isTeam } = useProvider();
  const [start, setStart] = useState(() => weekStart(todayKarachi()));
  const [employeeId, setEmployeeId] = useState("");
  const end = addDays(start, 7);
  const res = useResource<{ items: ScheduleItem[] }>("/providers/me/calendar" + qs({ from: `${start}T00:00:00+05:00`, to: `${end}T00:00:00+05:00`, employeeId }));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = todayKarachi();
  const byDay = (day: string) => (res.data?.items ?? []).filter((i) => karachiDay(i.start) === day);
  const total = res.data?.items.length ?? 0;

  return (
    <div className="stack-lg">
      <PageHeader title="Calendar" description={`${total} job${total === 1 ? "" : "s"} this week · Pakistan time`} actions={isTeam && <EmployeeFilter value={employeeId} onChange={setEmployeeId} />} />
      <div className="row wrap">
        <button className="icon-btn" aria-label="Previous week" onClick={() => setStart(addDays(start, -7))}>
          <ChevronLeft size={18} />
        </button>
        <strong>
          {dayLabel(dayStart(start))} – {dayLabel(dayStart(addDays(start, 6)))}
        </strong>
        <button className="icon-btn" aria-label="Next week" onClick={() => setStart(addDays(start, 7))}>
          <ChevronRight size={18} />
        </button>
        <button className="btn ghost sm" onClick={() => setStart(weekStart(today))}>
          This week
        </button>
      </div>
      <ErrorAlert message={res.error} retry={res.reload} />
      {res.loading && !res.data ? (
        <Skeleton rows={3} height={120} />
      ) : (
        <div className="week" style={{ opacity: res.loading ? 0.6 : 1 }}>
          {days.map((day) => {
            const items = byDay(day);
            return (
              <section key={day} className={"week-day" + (day === today ? " today" : "")}>
                <header>
                  <span>{dayLabel(dayStart(day))}</span>
                  {items.length > 0 && <span className="count">{items.length}</span>}
                </header>
                <div className="week-items">
                  {items.length === 0 && <span className="muted tiny">Free</span>}
                  {items.map((i) => (
                    <Link key={i.requestId} to={`/provider/jobs/${i.requestId}`} className={"week-item tone-" + STATUS_META[i.status].tone}>
                      <span className="num tiny strong">
                        {timeOnly(i.start)}–{timeOnly(i.end)}
                      </span>
                      <strong className="small truncate">{i.serviceName}</strong>
                      <span className="tiny truncate">{i.recipientName}</span>
                      {isTeam && i.assignedEmployeeName && <span className="tiny truncate muted">Staff: {i.assignedEmployeeName}</span>}
                      <StatusBadge status={i.status} />
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
