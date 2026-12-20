import { Link, NavLink, Outlet } from "react-router-dom";
import { Bell, CalendarCheck, Compass, Heart, House, UsersRound, Wallet } from "lucide-react";
import { useAuth } from "../features/auth/auth-context";
import { homeFor } from "../app/role-routes";
import { CustomerWorkspace } from "../features/customer/shared/favorites-context";
import { Brand } from "./brand";
import { NotificationBell } from "./notification-bell";
import { AccountMenu } from "./account-menu";
import { SiteFooter } from "./site-footer";

const CUSTOMER_LINKS = [
  { to: "/customer", label: "Home", icon: House, end: true },
  { to: "/discover", label: "Find services", icon: Compass },
  { to: "/bookings", label: "Bookings", icon: CalendarCheck },
  { to: "/customer/family", label: "Family", icon: UsersRound },
  { to: "/customer/saved", label: "Saved", icon: Heart },
  { to: "/customer/spending", label: "Spending", icon: Wallet },
];

/** Marketing pages, discovery and the customer area share one top navigation. */
export function SiteLayout() {
  const { user } = useAuth();
  const customer = user?.role === "CUSTOMER";
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Brand to={customer ? "/customer" : "/"} />
          <nav className="topnav desktop" aria-label="Main">
            {customer ? (
              CUSTOMER_LINKS.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end}>
                  <Icon size={16} /> <span>{label}</span>
                </NavLink>
              ))
            ) : (
              <>
                <NavLink to="/discover">
                  <Compass size={16} /> <span>Find services</span>
                </NavLink>
                {!user && <NavLink to="/apply">For professionals</NavLink>}
              </>
            )}
          </nav>
          <div className="topbar-actions">
            {!user && (
              <>
                <Link className="btn quiet sm" to="/login">
                  Sign in
                </Link>
                <Link className="btn sm" to="/register">
                  Get started
                </Link>
              </>
            )}
            {user && !customer && (
              <Link className="btn primary sm" to={homeFor(user.role)}>
                Open workspace
              </Link>
            )}
            {customer && (
              <>
                <NotificationBell to="/notifications" />
                <AccountMenu />
              </>
            )}
          </div>
        </div>
      </header>
      {customer ? (
        <CustomerWorkspace>
          <Outlet />
        </CustomerWorkspace>
      ) : (
        <Outlet />
      )}
      <SiteFooter />
      {customer && (
        <nav className="mobile-nav" aria-label="Customer">
          <NavLink to="/customer" end>
            <House size={20} /> Home
          </NavLink>
          <NavLink to="/discover">
            <Compass size={20} /> Discover
          </NavLink>
          <NavLink to="/bookings">
            <CalendarCheck size={20} /> Bookings
          </NavLink>
          <NavLink to="/customer/family">
            <UsersRound size={20} /> Family
          </NavLink>
          <NavLink to="/notifications">
            <Bell size={20} /> Alerts
          </NavLink>
        </nav>
      )}
    </>
  );
}
