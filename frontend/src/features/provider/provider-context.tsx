import { createContext, useContext, type ReactNode } from "react";
import { useResource } from "../../hooks/use-resource";
import type { ProviderProfile } from "../../types";
import { ErrorAlert, PageLoader } from "../../components/ui";

interface ProviderState {
  profile: ProviderProfile;
  isTeam: boolean;
  reload: () => void;
  setProfile: (p: ProviderProfile) => void;
}

const Ctx = createContext<ProviderState | null>(null);

/** The signed-in provider's own profile, shared across the provider portal. */
export function ProviderProvider({ children }: { children: ReactNode }) {
  const res = useResource<ProviderProfile>("/providers/me");
  if (!res.data && res.loading) return <PageLoader />;
  if (!res.data)
    return (
      <div className="page narrow">
        <ErrorAlert message={res.error || "Provider profile unavailable."} retry={res.reload} />
      </div>
    );
  return <Ctx.Provider value={{ profile: res.data, isTeam: res.data.businessType === "TEAM", reload: res.reload, setProfile: res.setData }}>{children}</Ctx.Provider>;
}

export function useProvider() {
  const x = useContext(Ctx);
  if (!x) throw new Error("ProviderProvider missing");
  return x;
}

export const businessTitle = (p: ProviderProfile, fallback: string) => (p.businessType === "TEAM" && p.businessName ? p.businessName : fallback);
