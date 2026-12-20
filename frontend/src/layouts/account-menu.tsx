import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, ChevronDown, LogOut, MapPinned, UserRound } from "lucide-react";
import { useAuth } from "../features/auth/auth-context";
import { Avatar } from "../components/ui";

/** Avatar button with a small dropdown: addresses, notifications, account, sign out. */
export function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (!user) return null;
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="user-chip" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Avatar name={user.name} size="sm" />
        <span className="name">{user.name.split(" ")[0]}</span>
        <ChevronDown size={15} className="hide-mobile" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            <strong className="truncate">{user.name}</strong>
            <span className="muted tiny truncate">{user.email}</span>
          </div>
          <Link role="menuitem" to="/addresses">
            <MapPinned size={16} /> Saved addresses
          </Link>
          <Link role="menuitem" to="/notifications">
            <Bell size={16} /> Notifications
          </Link>
          <Link role="menuitem" to="/account">
            <UserRound size={16} /> Account settings
          </Link>
          <button role="menuitem" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
