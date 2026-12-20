import { FavoriteButton } from "../shared/favorite-button";
import { Link, useParams, useSearchParams, useLocation } from "react-router-dom";
import { ArrowRight, BadgeCheck, Clock3, MapPin, Radius, Users } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import type { Page, PublicProvider, Review } from "../../../types";
import { AsyncBlock, Avatar, Badge, Card, CardHead, EmptyState, PageLoader, Stars, ErrorAlert } from "../../../components/ui";
import { cityLabel } from "../../../constants/places";
import { dateOnly, money, priceRange } from "../../../utils/format";
import { useAuth } from "../../auth/auth-context";
import { providerDisplayName } from "../discover/provider-card";

export function ProviderProfilePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const highlight = params.get("serviceId");
  const { user } = useAuth();
  const { state } = useLocation();
  const provider = useResource<PublicProvider>(`/providers/${id}`);
  const reviews = useResource<Page<Review>>(`/providers/${id}/reviews?limit=20`);
  const p = provider.data;

  if (provider.loading && !p) return <PageLoader />;
  if (!p)
    return (
      <main className="page narrow">
        <ErrorAlert message={provider.error || "Provider not found."} retry={provider.reload} />
        <Link to="/discover" className="back-link">
          Back to discovery
        </Link>
      </main>
    );

  const name = providerDisplayName(p);
  const offerings = [...p.offerings].sort((a, b) => (a.serviceId === highlight ? -1 : b.serviceId === highlight ? 1 : 0));
  const bookTo = (serviceId: string) => (user ? `/book/${p.id}?serviceId=${serviceId}` : "/login");

  return (
    <main className="page">
      <Link className="back-link" to="/discover">
        ← Back to results
      </Link>
      <section className="profile-hero on-dark">
        <Avatar name={name} size="lg" square lime />
        <div className="grow stack-sm">
          <div className="row wrap">
            <Badge tone="lime">
              <BadgeCheck size={13} /> Verified
            </Badge>
            {p.businessType === "TEAM" && (
              <Badge tone="dark" plain>
                <Users size={12} /> Team business
              </Badge>
            )}
            <Badge tone={p.isOnline ? "success" : "neutral"}>{p.isOnline ? "Online now" : "Offline"}</Badge>
          </div>
          <h1>{name}</h1>
          {p.businessType === "TEAM" && <span className="muted small">Managed by {p.name}</span>}
          <div className="row wrap small" style={{ gap: "6px 16px", color: "#d8ddd3" }}>
            <span className="row" style={{ gap: 6 }}>
              {p.rating !== null ? (
                <>
                  <Stars value={p.rating} /> {p.rating.toFixed(1)} · {p.reviewCount} reviews
                </>
              ) : (
                "No reviews yet"
              )}
            </span>
            <span className="row" style={{ gap: 6 }}>
              <MapPin size={14} /> {cityLabel(p.city)}
            </span>
            <span className="row" style={{ gap: 6 }}>
              <Radius size={14} /> Serves within {p.serviceRadiusKm} km
            </span>
            <span className="row" style={{ gap: 6 }}>
              <Clock3 size={14} /> {p.experienceYears} years experience
            </span>
          </div>
        </div>
        {user?.role === "CUSTOMER" && <FavoriteButton id={p.id} text />}
      </section>

      <div className="split">
        <div className="stack">
          <Card>
            <CardHead title="About" />
            <p style={{ whiteSpace: "pre-line" }}>{p.description}</p>
          </Card>
          <Card flush>
            <div className="card-section">
              <CardHead title="Reviews" description="Only customers with a completed booking can review." />
            </div>
            <AsyncBlock
              loading={reviews.loading}
              error={reviews.error}
              retry={reviews.reload}
              hasData={!!reviews.data?.items.length}
              empty={<EmptyState title="No reviews yet">Be the first to book and review this provider.</EmptyState>}
            >
              <div className="list">
                {reviews.data?.items.map((r) => (
                  <div className="list-row" key={r.id} style={{ alignItems: "flex-start" }}>
                    <Avatar name={r.reviewerFirstName} size="sm" />
                    <div className="grow stack-sm" style={{ gap: 4 }}>
                      <div className="row spread wrap">
                        <strong>{r.reviewerFirstName}</strong>
                        <span className="muted tiny">{dateOnly(r.createdAt)}</span>
                      </div>
                      <Stars value={r.rating} />
                      {r.comment && <p className="small">{r.comment}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </AsyncBlock>
          </Card>
        </div>
        <aside className="stack sticky">
          <Card>
            <CardHead title="Services & prices" description="Inspection fee is charged for the first visit; the final price comes in a quotation you approve." />
            <div className="stack-sm">
              {offerings.map((o) => (
                <div key={o.id} className={"offer-row" + (o.serviceId === highlight ? " highlight" : "")}>
                  <div className="grow">
                    <strong>{o.name}</strong>
                    <div className="muted tiny">{o.category}</div>
                    <div className="small">
                      Inspection <b className="num">{money(o.inspectionFee)}</b>
                      {priceRange(o.minPrice, o.maxPrice) && <span className="muted"> · Typical {priceRange(o.minPrice, o.maxPrice)}</span>}
                    </div>
                  </div>
                  {(!user || user.role === "CUSTOMER") && (
                    <Link className="btn primary sm" to={bookTo(o.serviceId)} state={user ? state : { from: `/providers/${p.id}` }}>
                      Book <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              ))}
            </div>
            {!user && <p className="muted small">Sign in as a customer to book.</p>}
          </Card>
        </aside>
      </div>
    </main>
  );
}
