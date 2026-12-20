import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { useUnread } from "../features/notifications/unread-context";

export function NotificationBell({ to }: { to: string }) {
  const { unread } = useUnread();
  return (
    <Link className="icon-btn" to={to} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
      <Bell size={19} />
      {unread > 0 && <span className="notif-dot">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
