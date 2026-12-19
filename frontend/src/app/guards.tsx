import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../features/auth/auth-context";
import { Loading, Empty } from "../components/ui";
export function AuthGuard({ customer = false }: { customer?: boolean }) {
  const { user, loading } = useAuth(),
    loc = useLocation();
  if (loading)
    return (
      <main>
        <Loading />
      </main>
    );
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: loc.pathname + loc.search }}
      />
    );
  if (customer && user.role !== "CUSTOMER")
    return (
      <main>
        <Empty title="Customer access required">
          Provider and admin portals are not implemented in this phase.
        </Empty>
      </main>
    );
  return <Outlet />;
}
