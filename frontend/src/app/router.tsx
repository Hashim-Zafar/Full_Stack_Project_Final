import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "../features/auth/auth-context";
import { AuthPage } from "../features/auth/auth-page";
import { Layout } from "./layout";
import { PortalLayout } from "./portal-layout";
import { AuthGuard } from "./guards";
import { HomePage } from "../features/home/home-page";
import { DiscoveryPage } from "../features/customer/discovery-page";
import { ProfilePage } from "../features/customer/profile-page";
import { CreateBooking } from "../features/bookings/create-booking";
import { BookingsPage } from "../features/bookings/bookings-page";
import { BookingDetail } from "../features/bookings/booking-detail";
import { AccountPage } from "../features/account/account-page";
import { NotificationsPage } from "../features/account/notifications-page";
import { ProviderDashboard } from "../features/provider/dashboard";
import { ProviderJobs } from "../features/portal/request-list";
import { ProviderProfilePage } from "../features/provider/profile";
import { ProviderServicesPage } from "../features/provider/services-page";
import { AdminDashboard } from "../features/admin/dashboard";
import { VerificationPage } from "../features/admin/verification";
import { UsersPage } from "../features/admin/users";
import { CatalogPage } from "../features/admin/catalog";
import { AdminBookings } from "../features/admin/disputes";
import { AuditPage } from "../features/admin/audit";
import { CustomerWorkspace } from "../features/customer/shared/favorites-context";
import { CustomerDashboardPage } from "../features/customer/dashboard/dashboard-page";
import { FamilyPage } from "../features/customer/family/family-page";
import { SavedProvidersPage } from "../features/customer/saved/saved-page";
import { SpendingPage } from "../features/customer/spending/spending-page";
import { RebookPage } from "../features/customer/shared/rebook-page";
export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="login" element={<AuthPage />} />
            <Route path="register" element={<AuthPage register />} />
            <Route element={<AuthGuard />}>
              <Route path="account" element={<AccountPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
            <Route element={<AuthGuard role="CUSTOMER" />}>
              <Route element={<CustomerWorkspace />}>
                <Route path="customer" element={<CustomerDashboardPage />} />
                <Route path="customer/family" element={<FamilyPage />} />
                <Route path="customer/saved" element={<SavedProvidersPage />} />
                <Route path="customer/spending" element={<SpendingPage />} />
                <Route path="bookings/:id/rebook" element={<RebookPage />} />
                <Route path="discover" element={<DiscoveryPage />} />
                <Route path="providers/:id" element={<ProfilePage />} />
                <Route path="book/:id" element={<CreateBooking />} />
                <Route path="bookings" element={<BookingsPage />} />
                <Route path="bookings/:id" element={<BookingDetail />} />
              </Route>
            </Route>
            <Route element={<AuthGuard role="PROVIDER" />}>
              <Route element={<PortalLayout />}>
                <Route path="provider" element={<ProviderDashboard />} />
                <Route path="provider/jobs" element={<ProviderJobs />} />
                <Route
                  path="provider/jobs/:id"
                  element={<BookingDetail role="PROVIDER" />}
                />
                <Route
                  path="provider/profile"
                  element={<ProviderProfilePage />}
                />
                <Route
                  path="provider/services"
                  element={<ProviderServicesPage />}
                />
              </Route>
            </Route>
            <Route element={<AuthGuard role="ADMIN" />}>
              <Route element={<PortalLayout />}>
                <Route path="admin" element={<AdminDashboard />} />
                <Route
                  path="admin/verification"
                  element={<VerificationPage />}
                />
                <Route path="admin/users" element={<UsersPage />} />
                <Route path="admin/catalog" element={<CatalogPage />} />
                <Route path="admin/bookings" element={<AdminBookings />} />
                <Route
                  path="admin/bookings/:id"
                  element={<BookingDetail role="ADMIN" />}
                />
                <Route path="admin/audit" element={<AuditPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
