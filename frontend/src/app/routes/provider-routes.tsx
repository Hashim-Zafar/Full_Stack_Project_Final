import { Navigate, Route, Routes } from "react-router-dom";
import { BarChart3, Bell, Briefcase, Building2, CalendarDays, Inbox, LayoutDashboard, UserRound, Users, Wrench } from "lucide-react";
import { PortalLayout, type NavGroup } from "../../layouts/portal-layout";
import { Badge } from "../../components/ui";
import { useAuth } from "../../features/auth/auth-context";
import { businessTitle, ProviderProvider, useProvider } from "../../features/provider/provider-context";
import { OnlineToggle } from "../../features/provider/shared/online-toggle";
import { DashboardPage } from "../../features/provider/dashboard/dashboard-page";
import { RequestsPage } from "../../features/provider/requests/requests-page";
import { JobsPage } from "../../features/provider/jobs/jobs-page";
import { JobDetailPage } from "../../features/provider/jobs/job-detail-page";
import { TeamPage } from "../../features/provider/team/team-page";
import { EmployeePage } from "../../features/provider/team/employee-page";
import { CalendarPage } from "../../features/provider/calendar/calendar-page";
import { ServicesPage } from "../../features/provider/services/services-page";
import { BusinessPage } from "../../features/provider/business/business-page";
import { EarningsPage } from "../../features/provider/earnings/earnings-page";
import { NotificationsPage } from "../../features/notifications/notifications-page";
import { AccountPage } from "../../features/account/account-page";

function ProviderShell() {
  const { user } = useAuth();
  const { profile, isTeam } = useProvider();
  const groups: NavGroup[] = [
    {
      items: [
        { to: "/provider", label: "Overview", icon: LayoutDashboard, end: true },
        { to: "/provider/requests", label: "Incoming requests", icon: Inbox },
        { to: "/provider/jobs", label: "Jobs", icon: Briefcase },
        { to: "/provider/calendar", label: "Calendar", icon: CalendarDays },
      ],
    },
    {
      title: "Business",
      items: [
        ...(isTeam ? [{ to: "/provider/team", label: "Team", icon: Users }] : []),
        { to: "/provider/services", label: "Services & pricing", icon: Wrench },
        { to: "/provider/earnings", label: "Earnings & analytics", icon: BarChart3 },
        { to: "/provider/business", label: "Business settings", icon: Building2 },
      ],
    },
    {
      title: "You",
      items: [
        { to: "/provider/notifications", label: "Notifications", icon: Bell },
        { to: "/provider/account", label: "Account", icon: UserRound },
      ],
    },
  ];
  return (
    <PortalLayout
      groups={groups}
      notificationsTo="/provider/notifications"
      topRight={<OnlineToggle />}
      badge={
        <>
          <strong className="truncate">{businessTitle(profile, user?.name ?? "Provider")}</strong>
          <small>{isTeam ? "Team business" : "Independent professional"}</small>
          {profile.verificationStatus !== "APPROVED" && (
            <span style={{ marginTop: 6 }}>
              <Badge tone="warn">{profile.verificationStatus}</Badge>
            </span>
          )}
        </>
      }
    />
  );
}

/** Mounted at /provider/* (lazy bundle). */
export default function ProviderRoutes() {
  return (
    <ProviderProvider>
      <Routes>
        <Route element={<ProviderShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="jobs/:id" element={<JobDetailPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="team" element={<TeamOnly><TeamPage /></TeamOnly>} />
          <Route path="team/:id" element={<TeamOnly><EmployeePage /></TeamOnly>} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="earnings" element={<EarningsPage />} />
          <Route path="business" element={<BusinessPage />} />
          <Route path="notifications" element={<NotificationsPage inPortal />} />
          <Route path="account" element={<AccountPage inPortal />} />
          <Route path="*" element={<Navigate to="/provider" replace />} />
        </Route>
      </Routes>
    </ProviderProvider>
  );
}

/** Independent providers never see staff screens. */
function TeamOnly({ children }: { children: React.ReactNode }) {
  const { isTeam } = useProvider();
  return isTeam ? <>{children}</> : <Navigate to="/provider" replace />;
}
