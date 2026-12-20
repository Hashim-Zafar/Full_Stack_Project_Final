import { Link, NavLink, Outlet } from "react-router-dom";
import { CalendarCheck, Compass, LogOut, MapPinned, Bell, UserRound } from "lucide-react";
import { useAuth } from "../features/auth/auth-context";
import { Avatar } from "../components/ui";
import { homeFor } from "../app/role-routes";
import { Brand } from "./brand";
import { CustomerWorkspace } from "../features/customer/shared/favorites-context";
import { CustomerNav } from "../features/customer/shared/customer-nav";
import { NotificationBell } from "./notification-bell";

/** Marketing pages, discovery and the customer area share this top navigation. */
export function SiteLayout() {
  const { user, logout } = useAuth();
  const customer = user?.role === "CUSTOMER";
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />
          <nav className="topnav desktop" aria-label="Main">
            <NavLink to="/discover">
              <Compass size={16} /> Find services
            </NavLink>
            {customer && (
              <>
                <NavLink to="/bookings">
                  <CalendarCheck size={16} /> My bookings
                </NavLink>
                <NavLink to="/addresses">
                  <MapPinned size={16} /> Addresses
                </NavLink>
              </>
            )}
            {!user && <NavLink to="/apply">Become a provider</NavLink>}
          </nav>
          <div className="topbar-actions">
            {!user && (
              <>
                <Link className="btn quiet sm" to="/login">
                  Sign in
                </Link>
                <Link className="btn primary sm" to="/register">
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
                <Link className="user-chip" to="/account">
                  <Avatar name={user.name} size="sm" />
                  <span className="name">{user.name.split(" ")[0]}</span>
                </Link>
                <button className="icon-btn hide-mobile" aria-label="Sign out" onClick={logout}>
                  <LogOut size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      {customer ? <CustomerWorkspace><CustomerNav /><Outlet /></CustomerWorkspace> : <Outlet />}
      <footer className="footer">
        <div className="footer-inner">
          <span>© Haazir · Twin-cities home services · Demonstration platform with fictional data</span>
          <span>Islamabad · Rawalpindi</span>
        </div>
      </footer>
      {customer && (
        <nav className="mobile-nav" aria-label="Customer">
          <NavLink to="/discover">
            <Compass size={20} /> Discover
          </NavLink>
          <NavLink to="/bookings">
            <CalendarCheck size={20} /> Bookings
          </NavLink>
          <NavLink to="/notifications">
            <Bell size={20} /> Alerts
          </NavLink>
          <NavLink to="/account">
            <UserRound size={20} /> Account
          </NavLink>
        </nav>
      )}
    </>
  );
}
