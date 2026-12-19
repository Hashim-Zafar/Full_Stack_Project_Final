import { useState } from "react";
import { Link } from "react-router-dom";
import { useCollection } from "../../api/use-collection";
import type { Booking, Role, Status } from "../../types/api";
import { Card, Empty, Pagination, StatusBadge } from "../../components/ui";
import { PortalHeading, ResourceState } from "../../components/portal-ui";
import { requestFor } from "../../app/role-routes";
import { date, label } from "../../utils/format";
const statuses: Status[] = [
  "REQUESTED",
  "ACCEPTED",
  "EN_ROUTE",
  "INSPECTING",
  "QUOTATION_PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "SETTLED",
  "DISPUTED",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
];
export function RequestList({ role }: { role: Role }) {
  const requests = useCollection<Booking>("/requests");
  const [filter, setFilter] = useState(""),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const filtered = requests.data.filter(
    (b) =>
      (!filter || b.status === filter) &&
      [
        b.id,
        b.service?.name,
        b.recipientName,
        b.customer?.name,
        b.provider?.user?.name,
        b.description,
      ].some((x) => x?.toLowerCase().includes(search.toLowerCase())),
  );
  return (
    <section className="stack">
      <div className="row spread wrap">
        <label>
          Search requests
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Service, recipient or booking ID"
          />
        </label>
        <label>
          Status
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn ghost" onClick={requests.reload}>
          Refresh
        </button>
      </div>
      <ResourceState {...requests} retry={requests.reload} />
      {!requests.loading &&
        !requests.error &&
        (!filtered.length ? (
          <Empty title="No matching requests" />
        ) : (
          <>
            <Card>
              <div className="table-scroll">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Service / ID</th>
                      <th>Recipient</th>
                      <th>Appointment</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice((page - 1) * 10, page * 10).map((b) => (
                      <tr key={b.id}>
                        <td>
                          <b>{b.service?.name || "Service"}</b>
                          <br />
                          <small className="muted">#{b.id.slice(0, 8)}</small>
                        </td>
                        <td>
                          {b.recipientName}
                          <br />
                          <small>{label(b.city)}</small>
                        </td>
                        <td>{date(b.scheduledAt)}</td>
                        <td>
                          <StatusBadge status={b.status} />
                        </td>
                        <td>
                          <Link
                            className="btn ghost"
                            to={requestFor(role, b.id)}
                          >
                            View details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Pagination
              page={page}
              total={filtered.length}
              limit={10}
              onPage={setPage}
            />
          </>
        ))}
    </section>
  );
}
export function ProviderJobs() {
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="My jobs"
        description="Review incoming requests and manage assigned work."
      />
      <RequestList role="PROVIDER" />
    </main>
  );
}
