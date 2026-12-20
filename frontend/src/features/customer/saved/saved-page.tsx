import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Heart, History, Star, MapPin } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import {
  Avatar,
  Card,
  EmptyState,
  ErrorAlert,
  Skeleton,
  Pager,
  Badge,
} from "../../../components/ui";
import type { Page } from "../../../types";
import { useFavorites } from "../shared/favorites-context";
import { FavoriteButton } from "../shared/favorite-button";
import type { SavedProvider } from "../customer-types";
import { dateOnly } from "../../../utils/format";
export function SavedProvidersPage() {
  const [tab, setTab] = useState<"favorites" | "recent">("favorites");
  const [page, setPage] = useState(1);
  const fav = useFavorites();
  const recent = useResource<Page<SavedProvider>>(
    tab === "recent" ? "/customer/recent-providers?page=" + page : null,
  );
  const list =
    tab === "favorites"
      ? fav.data.slice((page - 1) * 10, page * 10)
      : recent.data?.items || [];
  const total = tab === "favorites" ? fav.data.length : recent.data?.total || 0;
  const limit = tab === "favorites" ? 10 : recent.data?.limit || 20;
  const loading = tab === "favorites" ? fav.loading : recent.loading;
  const error = tab === "favorites" ? fav.error : recent.error || fav.error;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(total / limit)));
  useEffect(() => {
    if (tab === "favorites" && !loading && page !== currentPage)
      setPage(currentPage);
  }, [tab, loading, page, currentPage]);
  return (
    <main className="page customer-page stack">
      <div className="customer-page-heading">
        <div>
          <h1>Saved providers</h1>
          <p>
            Keep trusted professionals close for the next time you need help.
          </p>
        </div>
        <Link className="btn primary" to="/discover">
          Find providers <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="segmented customer-tabs">
        <button
          aria-pressed={tab === "favorites"}
          onClick={() => {
            setTab("favorites");
            setPage(1);
          }}
        >
          <Heart size={16} /> Favourites
        </button>
        <button
          aria-pressed={tab === "recent"}
          onClick={() => {
            setTab("recent");
            setPage(1);
          }}
        >
          <History size={16} /> Recently booked
        </button>
      </div>
      <ErrorAlert
        message={error}
        retry={() => {
          fav.reload();
          recent.reload();
        }}
      />
      {loading ? (
        <Skeleton />
      ) : list.length ? (
        <>
          <div className="customer-family-grid">
            {list.map((row) => {
              const p = row.provider;
              return (
                <Card key={row.providerId} className="saved-provider-card">
                  {p ? (
                    <>
                      <div className="row spread">
                        <Avatar name={p.businessName || p.name} size="lg" />
                        <FavoriteButton id={p.id} />
                      </div>
                      <div>
                        <h2>{p.businessName || p.name}</h2>
                        <div className="row wrap">
                          <Badge tone="success">Verified</Badge>
                          <span className="chip">
                            {p.isOnline ? "Online" : "Offline"}
                          </span>
                        </div>
                      </div>
                      <p className="muted">
                        {p.offerings.map((o) => o.name).join(" · ")}
                      </p>
                      <div className="row wrap muted">
                        <Star size={16} />
                        {p.rating ?? "Not rated"} · {p.reviewCount} reviews ·{" "}
                        {p.completedJobs ?? 0} jobs
                      </div>
                      {p.city && (
                        <div className="row muted">
                          <MapPin size={16} />
                          {p.city === "ISLAMABAD" ? "Islamabad" : "Rawalpindi"}
                        </div>
                      )}
                      {row.lastBookedAt && (
                        <small className="muted">
                          Last booked {dateOnly(row.lastBookedAt)}
                        </small>
                      )}
                      <Link className="btn primary full" to={"/providers/" + p.id}>
                        View profile <ArrowUpRight size={16} />
                      </Link>
                    </>
                  ) : (
                    <>
                      <div className="row spread">
                        <h2>Provider unavailable</h2>
                        {tab === "favorites" && (
                          <FavoriteButton id={row.providerId} />
                        )}
                      </div>
                      <p className="muted">
                        This provider is no longer publicly listed. You can
                        search for another professional.
                      </p>
                      <Link className="btn ghost" to="/discover">
                        Find a replacement
                      </Link>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
          <Pager
            page={page}
            limit={limit}
            total={total}
            onPage={setPage}
          />
        </>
      ) : (
        !error && (
          <EmptyState
            title={
              tab === "favorites" ? "No favourites yet" : "No recent providers"
            }
          >
            <Heart size={32} />
            <p>
              {tab === "favorites"
                ? "Tap the heart on a provider to save them here."
                : "Your previously booked providers will appear here."}
            </p>
            <Link to="/discover" className="btn primary">
              Find a service
            </Link>
          </EmptyState>
        )
      )}
    </main>
  );
}
