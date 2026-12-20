import {
  ArrowRight,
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
import { Card, ErrorAlert, Skeleton, Stat } from "../../../components/ui";
import { NextVisit } from "./next-visit";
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
          <p className="hero-kicker">{new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p>
          <h1>Good to see you, {user?.name.split(" ")[0]}.</h1>
          <p>Reliable help at home — for you and the people you look after.</p>
          <div className="row wrap">
            <Link className="btn primary hero-cta" to="/discover">
              <Search size={18} /> Find a service
            </Link>
            <Link className="btn hero-ghost" to="/customer/family">
              <UsersRound size={18} /> Family profiles
            </Link>
          </div>
        </div>
        <NextVisit booking={d?.upcoming[0]} />
      </section>
      <ErrorAlert message={dashboard.error} retry={dashboard.reload} />
      {dashboard.loading && !d ? (
        <Skeleton />
      ) : (
        d && (
          <>
            <div className="customer-stat-grid">
              <Link to="/bookings?tab=Active">
                <Stat label="Active bookings" value={d.activeBookings} icon={CalendarDays} tone="info" />
              </Link>
              <Link to="/bookings?status=REQUESTED">
                <Stat label="Waiting for a provider" value={d.pendingRequests} icon={Clock} tone="warn" />
              </Link>
              <Link to="/bookings?status=QUOTATION_PENDING">
                <Stat label="Quotes to review" value={d.quotationsAwaitingApproval} icon={FileCheck} tone="lime" variant={d.quotationsAwaitingApproval ? "lime" : undefined} hint={d.quotationsAwaitingApproval ? "Needs your decision" : undefined} />
              </Link>
              <Link to="/customer/spending">
                <Stat label="Spent this month" value={money(d.monthSpent)} icon={Wallet} variant="dark" hint={`${money(d.totalSpent)} all time`} />
              </Link>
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
              </div>
            </div>
          </>
        )
      )}
    </main>
  );
}
