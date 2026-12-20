import { Link } from "react-router-dom";
import { BellOff, CheckCheck, ChevronRight } from "lucide-react";
import { usePaged } from "../../hooks/use-paged";
import { useAction } from "../../hooks/use-action";
import type { Notification } from "../../types";
import { AsyncBlock, Card, EmptyState, PageHeader, Pager, Segmented } from "../../components/ui";
import { relative } from "../../utils/format";
import { bookingPathFor } from "../../app/role-routes";
import { useAuth } from "../auth/auth-context";
import { useUnread } from "./unread-context";

/** Shared notification inbox for customers, providers and platform managers. */
export function NotificationsPage({ inPortal }: { inPortal?: boolean }) {
  const { user } = useAuth();
  const { refresh, unread } = useUnread();
  const list = usePaged<Notification, { unreadOnly?: boolean }>("/notifications", { unreadOnly: undefined }, 20);
  const action = useAction({
    onSuccess: () => {
      list.reload();
      refresh();
    },
  });
  const open = (n: Notification) => {
    if (!n.readAt) void action.run(`/notifications/${n.id}/read`, "PATCH");
  };

  return (
    <main className={inPortal ? "stack-lg" : "page narrow"}>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You’re all caught up."}
        actions={
          <button className="btn ghost sm" disabled={!unread || action.busy} onClick={() => action.run("/notifications/read-all", "PATCH")}>
            <CheckCheck size={15} /> Mark all read
          </button>
        }
      />
      <Segmented
        label="Filter"
        value={list.filters.unreadOnly ? "unread" : "all"}
        options={[
          { value: "all", label: "All" },
          { value: "unread", label: "Unread" },
        ]}
        onChange={(v) => list.setFilter("unreadOnly", v === "unread" ? true : undefined)}
      />
      <Card flush>
        <AsyncBlock
          loading={list.loading}
          error={list.error}
          retry={list.reload}
          hasData={list.items.length > 0}
          empty={<EmptyState icon={BellOff} title="No notifications">Updates about bookings, quotes and payments appear here.</EmptyState>}
        >
          <div className="list">
            {list.items.map((n) => {
              const body = (
                <>
                  <span className={"notif-mark" + (n.readAt ? "" : " unread")} aria-label={n.readAt ? "Read" : "Unread"} />
                  <div className="grow">
                    <p className={n.readAt ? "" : "strong"}>{n.message}</p>
                    <span className="muted tiny">{relative(n.createdAt)}</span>
                  </div>
                  {n.requestId && <ChevronRight size={18} className="muted" />}
                </>
              );
              return n.requestId && user ? (
                <Link key={n.id} className="list-row" to={bookingPathFor(user.role, n.requestId)} onClick={() => open(n)}>
                  {body}
                </Link>
              ) : (
                <button key={n.id} className="list-row" onClick={() => open(n)}>
                  {body}
                </button>
              );
            })}
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
    </main>
  );
}
