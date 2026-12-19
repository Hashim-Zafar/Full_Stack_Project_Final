import { useState } from "react";
import { Link } from "react-router-dom";
import { useResource } from "../../api/use-resource";
import { api, errorText } from "../../api/client";
import { useAuth } from "../auth/auth-context";
import type { Page, Notification } from "../../types/api";
import {
  Card,
  ErrorBox,
  Loading,
  Empty,
  Pagination,
} from "../../components/ui";
import { requestFor } from "../../app/role-routes";
import { date } from "../../utils/format";
export function NotificationsPage() {
  const [unread, setUnread] = useState(false),
    [page, setPage] = useState(1),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { user } = useAuth(),
    notes = useResource<Page<Notification>>(
      "/notifications?page=" + page + (unread ? "&unreadOnly=true" : ""),
    );
  async function mark(id: string) {
    setBusy(true);
    setError("");
    try {
      await api("/notifications/" + id + "/read", "PATCH");
      notes.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="container narrow stack">
      <h1>Notifications</h1>
      <label className="row">
        <input
          type="checkbox"
          checked={unread}
          onChange={(e) => {
            setUnread(e.target.checked);
            setPage(1);
          }}
        />{" "}
        Unread only
      </label>
      <ErrorBox
        message={error || notes.error}
        retry={notes.error ? notes.reload : undefined}
      />
      {notes.loading ? (
        <Loading />
      ) : notes.data?.items.length ? (
        <>
          {notes.data.items.map((n) => (
            <Card key={n.id} className={!n.readAt ? "outlined" : ""}>
              <div className="row spread wrap">
                <div>
                  {n.type === "APPOINTMENT_REMINDER" && (
                    <div className="chip verified">Appointment reminder</div>
                  )}
                  <b>{n.message}</b>
                  <p className="muted">{date(n.createdAt)}</p>
                </div>
                <div className="row wrap">
                  {n.requestId && user && (
                    <Link to={requestFor(user.role, n.requestId)}>
                      View booking
                    </Link>
                  )}
                  {!n.readAt && (
                    <button
                      disabled={busy}
                      className="btn ghost"
                      onClick={() => mark(n.id)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
          <Pagination
            page={page}
            limit={notes.data.limit}
            total={notes.data.total}
            onPage={setPage}
          />
        </>
      ) : (
        <Empty title="You're all caught up" />
      )}
    </main>
  );
}
