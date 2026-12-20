import { Route } from "react-router-dom";
import { SiteLayout } from "../../layouts/site-layout";
import { AuthLayout } from "../../layouts/auth-layout";
import { GuestOnly, RequireRole } from "../guards";
import { HomePage } from "../../features/home/home-page";
import { LoginPage } from "../../features/auth/login-page";
import { RegisterPage } from "../../features/auth/register-page";
import { ApplyPage } from "../../features/apply/apply-page";
import { SubmittedPage } from "../../features/apply/submitted-page";
import { DiscoverPage } from "../../features/customer/discover/discover-page";
import { ProviderProfilePage } from "../../features/customer/provider-profile/provider-profile-page";
import { BookPage } from "../../features/customer/booking/book-page";
import { BookingsPage } from "../../features/customer/bookings/bookings-page";
import { BookingDetailPage } from "../../features/customer/bookings/booking-detail-page";
import { AddressesPage } from "../../features/customer/addresses/addresses-page";
import { NotificationsPage } from "../../features/notifications/notifications-page";
import { AccountPage } from "../../features/account/account-page";

import { CustomerDashboardPage } from "../../features/customer/dashboard/dashboard-page";
import { FamilyPage } from "../../features/customer/family/family-page";
import { SavedProvidersPage } from "../../features/customer/saved/saved-page";
import { SpendingPage } from "../../features/customer/spending/spending-page";
import { RebookPage } from "../../features/customer/shared/rebook-page";

/** Public site, auth/onboarding and the customer area. */
export const siteRoutes = (
  <>
    <Route element={<AuthLayout />}>
      <Route element={<GuestOnly />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="apply" element={<ApplyPage />} />
      </Route>
      <Route path="apply/submitted" element={<SubmittedPage />} />
    </Route>
    <Route element={<SiteLayout />}>
      <Route index element={<HomePage />} />
      <Route path="discover" element={<DiscoverPage />} />
      <Route path="providers/:id" element={<ProviderProfilePage />} />
      <Route element={<RequireRole role="CUSTOMER" />}>
        <Route path="customer" element={<CustomerDashboardPage />} />
        <Route path="customer/family" element={<FamilyPage />} />
        <Route path="customer/saved" element={<SavedProvidersPage />} />
        <Route path="customer/spending" element={<SpendingPage />} />
        <Route path="bookings/:id/rebook" element={<RebookPage />} />
        <Route path="book/:id" element={<BookPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="bookings/:id" element={<BookingDetailPage />} />
        <Route path="addresses" element={<AddressesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
    </Route>
  </>
);
