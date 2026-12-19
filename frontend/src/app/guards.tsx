import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../features/auth/auth-context";
import { Loading } from "../components/ui";
import type { Role } from "../types/api";
import { homeFor } from "./role-routes";
export function AuthGuard({ role }: { role?: Role }) {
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
  if (role && user.role !== role)
    return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
