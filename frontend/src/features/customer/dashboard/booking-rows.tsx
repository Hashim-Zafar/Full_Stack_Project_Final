import { ArrowUpRight, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../../components/ui";
import { dateOnly } from "../../../utils/format";
import type { BookingSummary } from "../customer-types";
export function BookingRows({
  bookings,
  empty,
}: {
  bookings: BookingSummary[];
  empty: string;
}) {
  if (!bookings.length)
    return (
      <div className="customer-empty">
        <CalendarDays size={26} />
        <p>{empty}</p>
      </div>
    );
  return (
    <div className="customer-booking-list">
      {bookings.map((b) => (
        <Link
          to={"/bookings/" + b.id}
          key={b.id}
          className="customer-booking-link"
        >
          <span className="service-icon">
            <CalendarDays size={19} />
          </span>
          <div className="grow">
            <strong>{b.serviceName}</strong>
            <small>
              For {b.recipientName} · {dateOnly(b.scheduledAt || b.createdAt)}
            </small>
          </div>
          <StatusBadge status={b.status} />
          <ArrowUpRight size={16} className="booking-arrow" />
        </Link>
      ))}
    </div>
  );
}
