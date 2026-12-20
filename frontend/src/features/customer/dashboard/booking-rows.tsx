import { CalendarDays } from "lucide-react";
import type { BookingSummary } from "../customer-types";
import { BookingRow } from "../shared/booking-row";

export function BookingRows({ bookings, empty }: { bookings: BookingSummary[]; empty: string }) {
  if (!bookings.length)
    return (
      <div className="customer-empty">
        <CalendarDays size={26} />
        <p>{empty}</p>
      </div>
    );
  return (
    <div className="booking-rows">
      {bookings.map((b) => (
        <BookingRow key={b.id} id={b.id} serviceName={b.serviceName} recipientName={b.recipientName} scheduledAt={b.scheduledAt} createdAt={b.createdAt} status={b.status} />
      ))}
    </div>
  );
}
