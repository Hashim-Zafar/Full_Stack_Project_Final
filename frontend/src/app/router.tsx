import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "../features/auth/auth-context";
import { AuthPage } from "../features/auth/auth-page";
import { Layout } from "./layout";
import { AuthGuard } from "./guards";
import { DiscoveryPage } from "../features/customer/discovery-page";
import { ProfilePage } from "../features/customer/profile-page";
import { CreateBooking } from "../features/bookings/create-booking";
import { BookingsPage } from "../features/bookings/bookings-page";
import { BookingDetail } from "../features/bookings/booking-detail";
import { AccountPage } from "../features/account/account-page";
import { NotificationsPage } from "../features/account/notifications-page";
import { Loading } from "../components/ui";
function Home() {
  const { user, loading } = useAuth();
  return loading ? (
    <main>
      <Loading />
    </main>
  ) : (
    <Navigate
      to={
        user?.role === "CUSTOMER" ? "/discover" : user ? "/account" : "/login"
      }
      replace
    />
  );
}
export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<AuthPage />} />
            <Route path="register" element={<AuthPage register />} />
            <Route element={<AuthGuard />}>
              <Route path="account" element={<AccountPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
            <Route element={<AuthGuard customer />}>
              <Route path="discover" element={<DiscoveryPage />} />
              <Route path="providers/:id" element={<ProfilePage />} />
              <Route path="book/:id" element={<CreateBooking />} />
              <Route path="bookings" element={<BookingsPage />} />
              <Route path="bookings/:id" element={<BookingDetail />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
