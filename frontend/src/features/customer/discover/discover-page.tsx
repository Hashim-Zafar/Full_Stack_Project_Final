import { useState } from "react";
import { Search, SearchX, SlidersHorizontal } from "lucide-react";
import { qs } from "../../../api/client";
import { useResource } from "../../../hooks/use-resource";
import { useAllPages } from "../../../hooks/use-all-pages";
import { useDebounced } from "../../../hooks/use-debounced";
import type { CatalogService, Category, Page, ProviderSort, PublicProvider } from "../../../types";
import { AsyncBlock, EmptyState, Modal, Pager, PageHeader } from "../../../components/ui";
import { useAuth } from "../../auth/auth-context";
import { FilterPanel } from "./filter-panel";
import { ProviderCard } from "./provider-card";
import { defaultFilters, discoveryQuery, useSearchFilters } from "./search-state";

const SORTS: { value: ProviderSort; label: string }[] = [
  { value: "recommended", label: "Best match" },
  { value: "distance", label: "Nearest" },
  { value: "rating", label: "Top rated" },
  { value: "price", label: "Lowest price" },
];
const LIMIT = 12;

export function DiscoverPage() {
  const { user } = useAuth();
  const customer = user?.role === "CUSTOMER";
  const { filters, setFilters, patch } = useSearchFilters();
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const services = useAllPages<CatalogService>("/services");
  const categories = useAllPages<Category>("/categories");

  // Signed-in customers get the personalised ranking when a service is chosen.
  const recommend = customer && !!filters.serviceId && filters.sort === "recommended";
  // Debounce the serialised URL (a string), so typing doesn't fire a request per keystroke.
  const path = useDebounced((recommend ? "/recommendations/providers" : "/providers") + qs({ ...discoveryQuery(filters), page, limit: LIMIT }), 300);
  const results = useResource<Page<PublicProvider>>(path);
  const update = (p: Parameters<typeof patch>[0]) => {
    patch(p);
    setPage(1);
  };
  const serviceName = services.data.find((s) => s.id === filters.serviceId)?.name;

  const panel = (
    <FilterPanel
      filters={filters}
      patch={update}
      services={services.data.filter((s) => s.isActive)}
      categories={categories.data.filter((c) => c.isActive)}
      signedInCustomer={customer}
      onReset={() => {
        setFilters(defaultFilters());
        setPage(1);
      }}
    />
  );

  return (
    <main className="page">
      <PageHeader
        eyebrow="Discover"
        title={serviceName ? `${serviceName} near you` : "Find a service provider"}
        description="Results respect each provider's service radius, working hours and real-time capacity."
      />
      <div className="discover">
        <aside className="discover-filters hide-mobile">{panel}</aside>
        <section className="stack">
          <div className="discover-toolbar">
            <div className="search-box">
              <Search size={16} />
              <input aria-label="Search providers" placeholder="Search by name or description" value={filters.search} onChange={(e) => update({ search: e.target.value })} />
            </div>
            <select className="input sort-select" aria-label="Sort by" value={filters.sort} onChange={(e) => update({ sort: e.target.value as ProviderSort })}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button className="btn ghost show-mobile-only" onClick={() => setShowFilters(true)}>
              <SlidersHorizontal size={16} /> Filters
            </button>
          </div>
          <div className="row spread small muted">
            <span>{results.data ? `${results.data.total} provider${results.data.total === 1 ? "" : "s"}` : " "}</span>
            {recommend && <span>Ranked for you by distance, quality, price and history</span>}
          </div>
          <AsyncBlock
            loading={results.loading}
            error={results.error}
            retry={results.reload}
            hasData={!!results.data?.items.length}
            rows={4}
            empty={
              <EmptyState icon={SearchX} title="No providers match">
                Try another time, widen the distance or remove the rating and budget filters.
              </EmptyState>
            }
          >
            <div className="grid-auto" style={{ opacity: results.loading ? 0.6 : 1 }}>
              {results.data?.items.map((p) => <ProviderCard key={p.id} provider={p} serviceId={filters.serviceId || undefined} />)}
            </div>
            {results.data && results.data.total > LIMIT && (
              <div className="card flush">
                <Pager page={page} total={results.data.total} limit={LIMIT} onPage={setPage} />
              </div>
            )}
          </AsyncBlock>
        </section>
      </div>
      {showFilters && (
        <Modal title="Filters" onClose={() => setShowFilters(false)}>
          {panel}
          <button className="btn primary block" onClick={() => setShowFilters(false)}>
            Show results
          </button>
        </Modal>
      )}
    </main>
  );
}
