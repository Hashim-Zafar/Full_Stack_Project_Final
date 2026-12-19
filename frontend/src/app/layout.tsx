import { Link, NavLink, Outlet } from "react-router-dom";
import { Bell, LogOut } from "lucide-react";
import { useAuth } from "../features/auth/auth-context";
import { homeFor } from "./role-routes";
import { CustomerNav } from "../features/customer/shared/customer-nav";
export function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <div className="nav-inner">
          <Link className="brand" to={user ? homeFor(user.role) : "/"}>
            <span className="brand-mark">H</span> haazir
          </Link>
          <nav
            className={
              user?.role === "CUSTOMER" ? "customer-topbar-spacer" : undefined
            }
          >
            {!user ? (
              <NavLink to="/discover">Find services</NavLink>
            ) : user.role !== "CUSTOMER" ? (
              <NavLink to={homeFor(user.role)}>Dashboard</NavLink>
            ) : null}
          </nav>
          <div className="row">
            {user ? (
              <>
                <NavLink aria-label="Notifications" to="/notifications">
                  <Bell size={20} />
                </NavLink>
                <NavLink to="/account">{user.name.split(" ")[0]}</NavLink>
                <button
                  className="icon-btn"
                  aria-label="Log out"
                  onClick={logout}
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link className="btn lime" to="/login">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
      {user?.role === "CUSTOMER" && <CustomerNav />}
      <Outlet />
    </>
  );
}
