import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../features/auth/auth-context";
import { Avatar } from "../components/ui";
import { Brand } from "./brand";
import { NotificationBell } from "./notification-bell";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  count?: number;
}
export interface NavGroup {
  title?: string;
  items: NavItem[];
}

/** Dark sidebar workspace used by both the provider and the platform manager portals. */
export function PortalLayout({ groups, badge, notificationsTo, topRight }: { groups: NavGroup[]; badge: ReactNode; notificationsTo: string; topRight?: ReactNode }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);
  const current = groups.flatMap((g) => g.items).find((i) => (i.end ? loc.pathname === i.to : loc.pathname.startsWith(i.to)));

  return (
    <div className={"portal" + (open ? " nav-open" : "")}>
      <aside className="sidebar on-dark" aria-label="Workspace navigation">
        <Brand to={groups[0]?.items[0]?.to} />
        <div className="sidebar-badge">{badge}</div>
        <nav className="side-nav">
          {groups.map((g, gi) => (
            <div key={gi} className="stack-sm" style={{ gap: 2 }}>
              {g.title && <div className="group">{g.title}</div>}
              {g.items.map(({ to, label, icon: Icon, end, count }) => (
                <NavLink key={to} to={to} end={end}>
                  <Icon size={18} />
                  <span>{label}</span>
                  {!!count && <span className="count">{count}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        {user && (
          <div className="sidebar-foot">
            <div className="user">
              <Avatar name={user.name} size="sm" lime />
              <div className="truncate">
                <span className="truncate small strong">{user.name}</span>
                <small className="truncate">{user.email}</small>
              </div>
            </div>
            <button className="btn quiet sm" style={{ color: "#c3c9bd", justifyContent: "flex-start" }} onClick={logout}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        )}
      </aside>
      <div className="drawer-backdrop" onClick={() => setOpen(false)} />
      <div className="portal-main">
        <header className="portal-top">
          <button className="icon-btn menu-btn" aria-label="Open navigation" onClick={() => setOpen(true)}>
            <Menu size={20} />
          </button>
          <span className="crumb truncate">{current?.label}</span>
          <div className="topbar-actions">
            {topRight}
            <NotificationBell to={notificationsTo} />
          </div>
        </header>
        <main className="portal-page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
