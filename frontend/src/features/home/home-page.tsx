import { useAllPages } from "../../hooks/use-all-pages";
import { useResource } from "../../hooks/use-resource";
import type { CatalogService, Page, PublicProvider } from "../../types";
import { useAuth } from "../auth/auth-context";
import { HeroSection } from "./hero-section";
import { FaqSection, FeatureBands, HowItWorks, ProCta, ServicesGrid, StatsStrip, TopProviders } from "./home-sections";

/** Public landing page. Figures come from the public catalog and provider APIs. */
export function HomePage() {
  const { user } = useAuth();
  const services = useAllPages<CatalogService>("/services");
  const featured = useResource<Page<PublicProvider>>("/providers?sort=rating&limit=6");
  const active = services.data.filter((s) => s.isActive);
  return (
    <main className="lp">
      <HeroSection services={active} />
      <div className="lp-body">
        <StatsStrip providers={featured.data?.total ?? null} services={active.length} />
        <ServicesGrid services={active} loading={services.loading} />
        <HowItWorks />
        <FeatureBands />
        <TopProviders providers={featured.data?.items ?? []} loading={featured.loading} />
        {user?.role !== "CUSTOMER" && user?.role !== "ADMIN" && <ProCta />}
        <FaqSection />
      </div>
    </main>
  );
}
