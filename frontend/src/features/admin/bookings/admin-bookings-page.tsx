import { useNavigate } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import type { Booking, BookingStatus } from "../../../types";
import { AsyncBlock, Card, DateTile, EmptyState, PageHeader, Pager, StatusBadge } from "../../../components/ui";
import { ALL_STATUSES, STATUS_META } from "../../../constants/status";
import { cityLabel } from "../../../constants/places";
import { dateTime, shortId } from "../../../utils/format";
import { employeeName } from "../../requests/booking-helpers";

/** Every booking on the platform, filterable by status. */
export function AdminBookingsPage() {
  const navigate = useNavigate();
  const list = usePaged<Booking, { status?: BookingStatus }>("/requests", { status: undefined }, 25);
  return (
    <div className="stack-lg">
      <PageHeader
        title="Bookings"
        description="Monitor every request across customers and providers."
        actions={
          <select className="input" style={{ width: "auto" }} aria-label="Status" value={list.filters.status ?? ""} onChange={(e) => list.setFilter("status", (e.target.value || undefined) as BookingStatus | undefined)}>
            <option value="">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>
        }
      />
      <Card flush>
        <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={ClipboardList} title="No bookings match" />}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer → Provider</th>
                  <th className="hide-mobile">When</th>
                  <th className="hide-mobile">City</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((b) => {
                  const staff = employeeName(b.assignedEmployee);
                  return (
                    <tr key={b.id} className="clickable" onClick={() => navigate(`/admin/bookings/${b.id}`)}>
                      <td>
                        <span className="row">
                          <DateTile date={b.scheduledAt} immediate={!b.scheduledAt} />
                          <span>
                            <strong>{b.service?.name}</strong>
                            <div className="muted tiny mono">{shortId(b.id)}</div>
                          </span>
                        </span>
                      </td>
                      <td className="small">
                        {b.customer?.name ?? "—"} → {b.provider?.user?.name ?? "—"}
                        {staff && <div className="muted tiny">Technician: {staff}</div>}
                      </td>
                      <td className="hide-mobile small nowrap">{b.scheduledAt ? dateTime(b.scheduledAt) : `Now · ${dateTime(b.createdAt)}`}</td>
                      <td className="hide-mobile small">{cityLabel(b.city)}</td>
                      <td>
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
    </div>
  );
}
