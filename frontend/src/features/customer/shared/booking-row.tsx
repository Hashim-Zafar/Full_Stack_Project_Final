import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { BookingStatus } from "../../../types";
import { DateTile, StatusBadge } from "../../../components/ui";
import { serviceIcon } from "../../../utils/service-icon";
import { timeOnly } from "../../../utils/format";

/** One booking in customer lists: date tile, service, who it’s for, status. */
export function BookingRow({ id, serviceName, recipientName, provider, scheduledAt, createdAt, status, extra }: { id: string; serviceName: string; recipientName: string; provider?: string | null; scheduledAt: string | null; createdAt: string; status: BookingStatus; extra?: string | null }) {
  const Icon = serviceIcon(serviceName);
  return (
    <Link className="booking-row" to={`/bookings/${id}`}>
      <DateTile date={scheduledAt} immediate={!scheduledAt} />
      <div className="grow booking-row-main">
        <strong className="row" style={{ gap: 8 }}>
          <Icon size={16} className="lime-ink" /> {serviceName}
        </strong>
        <span className="meta">
          <span>For {recipientName}</span>
          {provider && <span>with {provider}</span>}
          <span>{scheduledAt ? timeOnly(scheduledAt) : `requested ${timeOnly(createdAt)}`}</span>
          {extra && <span>{extra}</span>}
        </span>
      </div>
      <StatusBadge status={status} />
      <ChevronRight size={18} className="muted hide-mobile" />
    </Link>
  );
}
