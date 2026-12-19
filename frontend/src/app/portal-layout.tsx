import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  ShieldCheck,
  CalendarDays,
  Users,
  Layers,
  FileText,
} from "lucide-react";
import { useAuth } from "../features/auth/auth-context";
const provider = [
  { to: "/provider", name: "Overview", Icon: LayoutDashboard },
  { to: "/provider/jobs", name: "My jobs", Icon: ClipboardList },
  {
    to: "/provider/profile",
    name: "Profile & verification",
    Icon: ShieldCheck,
  },
  { to: "/provider/services", name: "Services & hours", Icon: CalendarDays },
];
const admin = [
  { to: "/admin", name: "Overview", Icon: LayoutDashboard },
  { to: "/admin/verification", name: "Verification", Icon: ShieldCheck },
  { to: "/admin/users", name: "Users", Icon: Users },
  { to: "/admin/catalog", name: "Service catalog", Icon: Layers },
  { to: "/admin/bookings", name: "Bookings & disputes", Icon: ClipboardList },
  { to: "/admin/audit", name: "Audit logs", Icon: FileText },
];
export function PortalLayout() {
  const { user } = useAuth();
  const links = user?.role === "ADMIN" ? admin : provider;
  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <div className="portal-sidebar-title">
          {user?.role === "ADMIN" ? "Administration" : "Provider workspace"}
        </div>
        <nav aria-label="Workspace">
          {links.map(({ to, name, Icon }, i) => (
            <NavLink end={i === 0} to={to} key={to}>
              <Icon size={19} />
              <span>{name}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">Haazir · Demo platform</div>
      </aside>
      <div className="portal-content">
        <Outlet />
      </div>
    </div>
  );
}
