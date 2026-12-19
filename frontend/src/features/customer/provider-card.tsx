import { Link } from "react-router-dom";
import { MapPin, Star, ArrowUpRight } from "lucide-react";
import { Card, Avatar, Verified } from "../../components/ui";
import type { Provider, Search } from "../../types/api";
import { money, label } from "../../utils/format";
import { FavoriteButton } from "./shared/favorite-button";
import type { FamilyMember } from "./customer-types";
import { serialize } from "./search-state";
export function ProviderCard({
  provider: p,
  search,
  family,
}: {
  provider: Provider;
  search: Search;
  family?: FamilyMember;
}) {
  const o =
    p.offerings.find((o) => o.serviceId === search.serviceId) || p.offerings[0];
  return (
    <Card className="provider-card">
      <div className="row spread align-start">
        <div className="row align-start">
          <Avatar name={p.name} large />
          <div>
            <h2>{p.businessName || p.name}</h2>
            <div className="row wrap">
              <Verified />
              <span className="chip">
                {p.isOnline ? "Online now" : "Offline"}
              </span>
            </div>
            <div className="row wrap muted">
              <Star size={15} />
              {p.rating === null
                ? "Not yet rated"
                : p.rating + " (" + p.reviewCount + " reviews)"}{" "}
              · {p.experienceYears} years experience · {p.completedJobs ?? 0}{" "}
              completed jobs
            </div>
          </div>
        </div>
        {p.matchScore !== undefined && (
          <div className="match">
            <strong>{p.matchScore.toFixed(1)}</strong>
            <small>Match score</small>
          </div>
        )}
      </div>
      <p className="muted">{p.description || o?.name}</p>
      <div className="details-strip">
        <span>
          <MapPin size={15} />
          {p.distanceKm === null
            ? "Distance unavailable"
            : p.distanceKm.toFixed(1) + " km away"}
        </span>
        <span>
          Inspection <b>{o ? money(o.inspectionFee) : "—"}</b>
        </span>
        <span>
          Estimate{" "}
          <b>
            {o?.minPrice != null
              ? money(o.minPrice) +
                (o.maxPrice != null ? " – " + money(o.maxPrice) : "")
              : "After inspection"}
          </b>
        </span>
      </div>
      {p.features && p.weights && (
        <details>
          <summary>Why this rank?</summary>
          <div className="score-grid">
            {Object.entries(p.features).map(([k, v]) => (
              <div key={k}>
                <small>
                  {label(k)} · {Math.round((p.weights?.[k] ?? 0) * 100)}% weight
                </small>
                <progress max={1} value={v} />
              </div>
            ))}
          </div>
        </details>
      )}
      <div className="row end wrap">
        <FavoriteButton id={p.id} />
        <Link
          className="btn lime"
          to={"/providers/" + p.id + "?" + serialize(search)}
          state={{ family }}
        >
          View profile <ArrowUpRight size={16} />
        </Link>
      </div>
    </Card>
  );
}
