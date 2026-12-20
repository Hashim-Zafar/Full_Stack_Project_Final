import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  CalendarDays,
  UsersRound,
  Heart,
  Wallet,
  MapPinned,
} from "lucide-react";
const links = [
  { to: "/customer", title: "Overview", Icon: LayoutDashboard },
  { to: "/discover", title: "Find services", Icon: Search },
  { to: "/bookings", title: "Bookings", Icon: CalendarDays },
  { to: "/customer/family", title: "Family", Icon: UsersRound },
  { to: "/customer/saved", title: "Saved providers", Icon: Heart },
  { to: "/addresses", title: "Addresses", Icon: MapPinned },
  { to: "/customer/spending", title: "Spending", Icon: Wallet },
];
export function CustomerNav() {
  return (
    <div className="customer-nav">
      <nav aria-label="Customer workspace">
        {links.map(({ to, title, Icon }) => (
          <NavLink to={to} end={to === "/customer"} key={to}>
            <Icon size={17} strokeWidth={1.8} />
            <span>{title}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
