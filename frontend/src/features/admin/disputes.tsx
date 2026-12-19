import { useState } from "react";
import { Link } from "react-router-dom";
import { useResource } from "../../api/use-resource";
import { useMutation } from "../../api/use-mutation";
import { Card, Empty, Pagination, StatusBadge } from "../../components/ui";
import {
  Feedback,
  ResourceState,
  PortalHeading,
} from "../../components/portal-ui";
import type { AdminDispute } from "../../types/portal";
import type { Page } from "../../types/api";
import { date, label } from "../../utils/format";
import { RequestList } from "../portal/request-list";
function DisputeRow({ d, refresh }: { d: AdminDispute; refresh: () => void }) {
  const m = useMutation(refresh),
    [status, setStatus] = useState("RESOLVED"),
    [resolution, setResolution] = useState("");
  return (
    <Card>
      <div className="row spread wrap">
        <h2>Dispute #{d.id.slice(0, 8)}</h2>
        <StatusBadge status={d.status} />
      </div>
      <p>{d.reason}</p>
      <p className="muted">{date(d.createdAt)}</p>
      <Link to={"/admin/bookings/" + d.requestId}>
        Inspect booking, messages and evidence →
      </Link>
      {d.resolution && (
        <p>
          <b>Resolution:</b> {d.resolution}
        </p>
      )}
      {d.status === "OPEN" && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm("Record this final dispute decision?"))
              void m.run("/admin/disputes/" + d.id, "PATCH", {
                status,
                resolution: resolution.trim(),
              });
          }}
        >
          <label>
            Decision
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </label>
          <label>
            Resolution
            <textarea
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              required
              minLength={5}
              maxLength={2000}
            />
          </label>
          <p className="muted">
            This records the decision only. It does not automatically settle or
            refund payment.
          </p>
          <Feedback {...m} />
          <button className="btn lime" disabled={m.busy}>
            Save dispute decision
          </button>
        </form>
      )}
    </Card>
  );
}
export function Disputes() {
  const [filter, setFilter] = useState("OPEN"),
    [page, setPage] = useState(1);
  const rows = useResource<Page<AdminDispute>>(
    "/admin/disputes?page=" + page + (filter ? "&status=" + filter : ""),
  );
  return (
    <div className="stack">
      <label>
        Dispute status
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All disputes</option>
          {["OPEN", "RESOLVED", "REJECTED"].map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </label>
      <ResourceState {...rows} retry={rows.reload} />
      {rows.data?.items.map((d) => (
        <DisputeRow key={d.id} d={d} refresh={rows.reload} />
      ))}
      {rows.data?.items.length === 0 && (
        <Empty title="No disputes in this category" />
      )}
      {rows.data && (
        <Pagination
          page={page}
          total={rows.data.total}
          limit={rows.data.limit}
          onPage={setPage}
        />
      )}
    </div>
  );
}
export function AdminBookings() {
  const [tab, setTab] = useState("bookings");
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Bookings & disputes"
        description="Inspect platform requests and record dispute decisions."
      />
      <div className="segmented">
        <button
          onClick={() => setTab("bookings")}
          className={tab === "bookings" ? "selected" : ""}
        >
          All bookings
        </button>
        <button
          onClick={() => setTab("disputes")}
          className={tab === "disputes" ? "selected" : ""}
        >
          Disputes
        </button>
      </div>
      {tab === "bookings" ? <RequestList role="ADMIN" /> : <Disputes />}
    </main>
  );
}
