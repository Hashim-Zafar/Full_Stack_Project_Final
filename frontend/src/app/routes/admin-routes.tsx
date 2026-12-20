import { Navigate, Route, Routes } from "react-router-dom";
import { Bell, ClipboardList, FileCheck2, Gavel, LayoutDashboard, Layers, Mail, Receipt, ScrollText, ShieldCheck, UserRound, Users } from "lucide-react";
import { PortalLayout, type NavGroup } from "../../layouts/portal-layout";
import { useResource } from "../../hooks/use-resource";
import type { AdminDashboard, Page } from "../../types";
import { AdminDashboardPage } from "../../features/admin/dashboard/admin-dashboard-page";
import { ApplicationsPage } from "../../features/admin/applications/applications-page";
import { ApplicationDetailPage } from "../../features/admin/applications/application-detail-page";
import { ProvidersPage } from "../../features/admin/providers/providers-page";
import { UsersPage } from "../../features/admin/users/users-page";
import { CatalogPage } from "../../features/admin/catalog/catalog-page";
import { AdminBookingsPage } from "../../features/admin/bookings/admin-bookings-page";
import { AdminBookingDetailPage } from "../../features/admin/bookings/admin-booking-detail-page";
import { DisputesPage } from "../../features/admin/disputes/disputes-page";
import { TransactionsPage } from "../../features/admin/transactions/transactions-page";
import { EmailLogsPage } from "../../features/admin/emails/email-logs-page";
import { AuditPage } from "../../features/admin/audit/audit-page";
import { NotificationsPage } from "../../features/notifications/notifications-page";
import { AccountPage } from "../../features/account/account-page";

function AdminShell() {
  // Sidebar counters come from real endpoints (pending applications, open disputes).
  const dash = useResource<AdminDashboard>("/admin/dashboard");
  const disputes = useResource<Page<unknown>>("/admin/disputes?status=OPEN&limit=1");
  const groups: NavGroup[] = [
    {
      items: [
        { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
        { to: "/admin/applications", label: "Applications", icon: FileCheck2, count: dash.data?.pendingApplications },
        { to: "/admin/providers", label: "Providers", icon: ShieldCheck },
        { to: "/admin/users", label: "Accounts", icon: Users },
      ],
    },
    {
      title: "Marketplace",
      items: [
        { to: "/admin/bookings", label: "Bookings", icon: ClipboardList },
        { to: "/admin/disputes", label: "Disputes", icon: Gavel, count: disputes.data?.total },
        { to: "/admin/transactions", label: "Transactions", icon: Receipt },
        { to: "/admin/catalog", label: "Service catalog", icon: Layers },
      ],
    },
    {
      title: "System",
      items: [
        { to: "/admin/emails", label: "Email delivery", icon: Mail },
        { to: "/admin/audit", label: "Audit log", icon: ScrollText },
        { to: "/admin/notifications", label: "Notifications", icon: Bell },
        { to: "/admin/account", label: "Account", icon: UserRound },
      ],
    },
  ];
  return (
    <PortalLayout
      groups={groups}
      notificationsTo="/admin/notifications"
      badge={
        <>
          <strong>Platform manager</strong>
          <small>Haazir administration</small>
        </>
      }
    />
  );
}

/** Mounted at /admin/* (lazy bundle). */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminShell />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="applications/:id" element={<ApplicationDetailPage />} />
        <Route path="providers" element={<ProvidersPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="bookings/:id" element={<AdminBookingDetailPage />} />
        <Route path="disputes" element={<DisputesPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="emails" element={<EmailLogsPage />} />
        <Route path="audit" element={<AuditPage />} />
        <Route path="notifications" element={<NotificationsPage inPortal />} />
        <Route path="account" element={<AccountPage inPortal />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
