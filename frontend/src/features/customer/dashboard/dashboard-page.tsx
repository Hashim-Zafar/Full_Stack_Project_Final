import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  FileCheck,
  Wallet,
  UsersRound,
  Heart,
  Search,
  Bell,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useResource } from "../../../hooks/use-resource";
import { Card, ErrorAlert, Skeleton } from "../../../components/ui";
import { useAuth } from "../../auth/auth-context";
import { money } from "../../../utils/format";
import type { CustomerDashboard } from "../customer-types";
import { BookingRows } from "./booking-rows";
export function CustomerDashboardPage() {
  const { user } = useAuth();
  const dashboard = useResource<CustomerDashboard>("/customer/dashboard");
  const d = dashboard.data;
  return (
    <main className="customer-page page stack">
      <section className="customer-hero">
        <div className="stack customer-hero-copy">
          <p className="hero-kicker">Your Haazir workspace</p>
          <h1>Good to see you, {user?.name.split(" ")[0]}.</h1>
          <p>Get reliable help at home, even when you're miles away.</p>
          <Link className="btn primary hero-cta" to="/discover">
            <Search size={19} /> Find a service <ArrowRight size={18} />
          </Link>
        </div>
        <div className="hero-side">
          <div className="hero-orbit" />
          <div className="hero-house">
            <UsersRound size={42} strokeWidth={1.4} />
          </div>
          <div className="hero-side-caption">
            <strong>Here for your household.</strong>
            <span>Islamabad · Rawalpindi</span>
          </div>
        </div>
      </section>
      <ErrorAlert message={dashboard.error} retry={dashboard.reload} />
      {dashboard.loading && !d ? (
        <Skeleton />
      ) : (
        d && (
          <>
            <div className="customer-stat-grid">
              {[
                {
                  name: "Active bookings",
                  value: d.activeBookings,
                  Icon: CalendarDays,
                  to: "/bookings?tab=Active",
                },
                {
                  name: "Pending requests",
                  value: d.pendingRequests,
                  Icon: Clock,
                  to: "/bookings?status=REQUESTED",
                },
                {
                  name: "Quotations to review",
                  value: d.quotationsAwaitingApproval,
                  Icon: FileCheck,
                  to: "/bookings?status=QUOTATION_PENDING",
                },
                {
                  name: "Spent this month",
                  value: money(d.monthSpent),
                  Icon: Wallet,
                  to: "/customer/spending",
                },
              ].map(({ name, value, Icon, to }) => (
                <Link className="customer-stat" to={to} key={name}>
                  <div className="row spread">
                    <span className="service-icon">
                      <Icon size={20} />
                    </span>
                    <ArrowUpRight size={17} />
                  </div>
                  <small>{name}</small>
                  <strong>{value}</strong>
                </Link>
              ))}
            </div>
            <div className="customer-dashboard-grid">
              <div className="stack">
                <Card>
                  <div className="row spread">
                    <h2>Upcoming appointments</h2>
                    <Link
                      className="customer-text-link"
                      to="/bookings?tab=Upcoming"
                    >
                      View all <ArrowRight size={15} />
                    </Link>
                  </div>
                  <BookingRows
                    bookings={d.upcoming}
                    empty="No upcoming appointments. Schedule help whenever you need it."
                  />
                </Card>
                <Card>
                  <div className="row spread">
                    <h2>Recent activity</h2>
                    <Link className="customer-text-link" to="/bookings">
                      View bookings <ArrowRight size={15} />
                    </Link>
                  </div>
                  <BookingRows
                    bookings={d.recent}
                    empty="Your recent service requests will appear here."
                  />
                </Card>
              </div>
              <div className="stack">
                <Card className="customer-quick-card">
                  <h2>Your household</h2>
                  <p className="muted">
                    Save the people you book for regularly and keep their
                    service history together.
                  </p>
                  <Link className="customer-quick-link" to="/customer/family">
                    <span className="service-icon">
                      <UsersRound size={20} />
                    </span>
                    <div className="grow">
                      <strong>Family profiles</strong>
                      <small>{d.familyCount} saved</small>
                    </div>
                    <ArrowRight size={17} />
                  </Link>
                  <Link className="customer-quick-link" to="/customer/saved">
                    <span className="service-icon">
                      <Heart size={20} />
                    </span>
                    <div className="grow">
                      <strong>Favourite providers</strong>
                      <small>{d.favoriteCount} saved</small>
                    </div>
                    <ArrowRight size={17} />
                  </Link>
                  <Link className="customer-quick-link" to="/notifications">
                    <span className="service-icon">
                      <Bell size={20} />
                    </span>
                    <div className="grow">
                      <strong>Notifications</strong>
                      <small>{d.unreadNotifications} unread</small>
                    </div>
                    <ArrowRight size={17} />
                  </Link>
                </Card>
                <Card className="customer-spend-summary">
                  <p>Total settled spending</p>
                  <strong>{money(d.totalSpent)}</strong>
                  <span className="muted">All time · simulated payments</span>
                  <Link className="btn ghost" to="/customer/spending">
                    View spending <ArrowRight size={17} />
                  </Link>
                </Card>
              </div>
            </div>
          </>
        )
      )}
    </main>
  );
}
