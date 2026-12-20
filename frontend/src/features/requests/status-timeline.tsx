import type { Booking } from "../../types";
import { Card, CardHead } from "../../components/ui";
import { STATUS_META } from "../../constants/status";
import { dateTime } from "../../utils/format";

export function StatusTimeline({ booking }: { booking: Booking }) {
  return (
    <Card>
      <CardHead title="Activity" />
      <ol className="timeline">
        {(booking.history ?? []).map((h) => (
          <li key={h.id}>
            <span className="dot" />
            <div>
              <strong>{STATUS_META[h.newStatus]?.label ?? h.newStatus}</strong>
              <p className="muted small">
                {dateTime(h.createdAt)}
                {h.note ? ` · ${h.note}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
