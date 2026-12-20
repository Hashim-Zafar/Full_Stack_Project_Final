import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../features/auth/auth-context";
import { UnreadProvider } from "../features/notifications/unread-context";
import { PageLoader, ToastProvider } from "../components/ui";
import { RequireRole } from "./guards";
import { siteRoutes } from "./routes/site-routes";
import { ScrollToTop } from "./scroll-to-top";

// Portals are split into their own bundles; customers never download them.
const ProviderPortal = lazy(() => import("./routes/provider-routes"));
const AdminPortal = lazy(() => import("./routes/admin-routes"));

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UnreadProvider>
          <ToastProvider>
            <ScrollToTop />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {siteRoutes}
                <Route element={<RequireRole role="PROVIDER" />}>
                  <Route path="provider/*" element={<ProviderPortal />} />
                </Route>
                <Route element={<RequireRole role="ADMIN" />}>
                  <Route path="admin/*" element={<AdminPortal />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ToastProvider>
        </UnreadProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
