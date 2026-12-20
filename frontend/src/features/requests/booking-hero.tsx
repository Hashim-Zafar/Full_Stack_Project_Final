import { CalendarClock, Clock3, HardHat, MapPin, Phone, UserRound } from "lucide-react";
import type { Booking, Role } from "../../types";
import { StatusBadge } from "../../components/ui";
import { PROGRESS_STEPS, STATUS_META, CLOSED_STATUSES } from "../../constants/status";
import { durationLabel } from "../../constants/schedule";
import { cityLabel } from "../../constants/places";
import { dateTime, shortId } from "../../utils/format";
import { employeeName } from "./booking-helpers";

/** Dark summary header: what, who, where, when and a progress tracker. */
export function BookingHero({ booking: b, role }: { booking: Booking; role: Role }) {
  const reached = new Set(b.history?.map((h) => h.newStatus) ?? [b.status]);
  const currentIndex = PROGRESS_STEPS.findIndex((s) => s.status === b.status);
  const lastReached = Math.max(...PROGRESS_STEPS.map((s, i) => (reached.has(s.status) ? i : -1)));
  const closed = CLOSED_STATUSES.includes(b.status);
  const staff = employeeName(b.assignedEmployee);
  const providerName = b.provider?.user?.name ?? "Provider";

  return (
    <section className="booking-hero on-dark">
      <div className="row spread wrap">
        <div className="stack-sm" style={{ minWidth: 0 }}>
          <span className="muted small mono">
            {shortId(b.id)} · {b.requestType === "IMMEDIATE" ? "Immediate" : "Scheduled"}
          </span>
          <h1>{b.service?.name ?? "Service request"}</h1>
        </div>
        <StatusBadge status={b.status} />
      </div>
      {role === "CUSTOMER" && <p className="hero-hint">{STATUS_META[b.status].customerHint}</p>}
      {!closed && (
        <div className="tracker" style={{ ["--steps" as string]: PROGRESS_STEPS.length }}>
          {PROGRESS_STEPS.map((s, i) => (
            <div key={s.status} className={"step " + (i === currentIndex ? "current" : i <= lastReached ? "done" : "")}>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      )}
      <div className="hero-facts">
        <div>
          <CalendarClock size={16} />
          <span>{b.scheduledAt ? dateTime(b.scheduledAt) : "As soon as possible"}</span>
        </div>
        <div>
          <Clock3 size={16} />
          <span>{durationLabel(b.durationMinutes)} expected</span>
        </div>
        <div>
          <MapPin size={16} />
          <span>
            {b.serviceAddress}, {cityLabel(b.city)}
          </span>
        </div>
        <div>
          <UserRound size={16} />
          <span>For {b.recipientName}</span>
        </div>
        {b.recipientPhone && (
          <div>
            <Phone size={16} />
            <span>{b.recipientPhone}</span>
          </div>
        )}
        {role !== "PROVIDER" && (
          <div>
            <HardHat size={16} />
            <span>
              {providerName}
              {staff && ` · technician ${staff}`}
            </span>
          </div>
        )}
        {role !== "CUSTOMER" && b.customer && (
          <div>
            <UserRound size={16} />
            <span>Booked by {b.customer.name}</span>
          </div>
        )}
      </div>
    </section>
  );
}
