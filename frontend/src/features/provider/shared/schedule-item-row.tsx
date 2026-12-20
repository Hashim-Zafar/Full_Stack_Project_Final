import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { ScheduleItem } from "../../../types";
import { Avatar, StatusBadge } from "../../../components/ui";
import { dayLabel, timeOnly } from "../../../utils/format";

export function ScheduleItemRow({ item, showEmployee }: { item: ScheduleItem; showEmployee: boolean }) {
  return (
    <Link className="list-row" to={`/provider/jobs/${item.requestId}`}>
      <div className="time-block">
        <span className="tiny muted">{dayLabel(item.start)}</span>
        <strong className="num">{timeOnly(item.start)}</strong>
      </div>
      <div className="grow">
        <strong>{item.serviceName}</strong>
        <div className="meta">
          <span>For {item.recipientName}</span>
          <span>
            until {timeOnly(item.end)} · {item.requestType === "IMMEDIATE" ? "Immediate" : "Scheduled"}
          </span>
        </div>
      </div>
      {showEmployee && item.assignedEmployeeName && (
        <span className="row small hide-mobile" style={{ gap: 6 }}>
          <Avatar name={item.assignedEmployeeName} size="sm" /> {item.assignedEmployeeName.split(" ")[0]}
        </span>
      )}
      <StatusBadge status={item.status} />
      <ChevronRight size={18} className="muted hide-mobile" />
    </Link>
  );
}
