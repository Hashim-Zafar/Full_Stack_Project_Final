import { Link } from "react-router-dom";
import { ArrowRight, CalendarPlus } from "lucide-react";
import type { BookingSummary } from "../customer-types";
import { StatusBadge } from "../../../components/ui";
import { dateTime } from "../../../utils/format";
import { serviceIcon } from "../../../utils/service-icon";

/** The customer's next scheduled visit, or a prompt to book one. */
export function NextVisit({ booking }: { booking?: BookingSummary }) {
  if (!booking)
    return (
      <div className="next-visit empty">
        <CalendarPlus size={26} />
        <strong>No visits scheduled</strong>
        <span>Book help for yourself or a family member.</span>
        <Link className="btn primary sm" to="/discover">
          Book a service
        </Link>
      </div>
    );
  const Icon = serviceIcon(booking.serviceName);
  return (
    <Link className="next-visit" to={`/bookings/${booking.id}`}>
      <span className="eyebrow">Next visit</span>
      <div className="row" style={{ gap: 12 }}>
        <span className="next-visit-icon">
          <Icon size={22} />
        </span>
        <div className="grow">
          <strong>{booking.serviceName}</strong>
          <span className="small">For {booking.recipientName}</span>
        </div>
      </div>
      <span className="next-visit-when">{booking.scheduledAt ? dateTime(booking.scheduledAt) : "As soon as possible"}</span>
      <div className="row spread">
        <StatusBadge status={booking.status} />
        <span className="row small strong" style={{ gap: 4 }}>
          Track <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
