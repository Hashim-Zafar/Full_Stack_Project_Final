import { Link, useLocation } from "react-router-dom";
import { BadgeCheck, MapPin, Sparkles, Star, Users } from "lucide-react";
import type { PublicProvider } from "../../../types";
import { Avatar, Badge } from "../../../components/ui";
import { cityLabel } from "../../../constants/places";
import { money } from "../../../utils/format";
import { serviceIcon } from "../../../utils/service-icon";
import { useAuth } from "../../auth/auth-context";
import { FavoriteButton } from "../shared/favorite-button";

export const providerDisplayName = (p: Pick<PublicProvider, "name" | "businessName" | "businessType">) =>
  p.businessType === "TEAM" && p.businessName ? p.businessName : p.name;

/** Discovery result card. Shows only public provider data. */
export function ProviderCard({ provider: p, serviceId, compact }: { provider: PublicProvider; serviceId?: string; compact?: boolean }) {
  const { user } = useAuth();
  const { state } = useLocation();
  const name = providerDisplayName(p);
  const offer = p.offerings.find((o) => o.serviceId === serviceId) ?? p.offerings[0];
  const OfferIcon = serviceIcon(offer?.name);
  return (
    <div className="provider-card-wrap">
      <Link state={state} className="provider-card" to={`/providers/${p.id}${serviceId ? `?serviceId=${serviceId}` : ""}`}>
        <div className="pc-head">
          <Avatar name={name} square lime={p.businessType === "TEAM"} />
          <div className="grow">
            <strong className="pc-name">{name}</strong>
            <span className="pc-sub">
              <BadgeCheck size={13} /> Verified
              {p.businessType === "TEAM" && (
                <>
                  {" · "}
                  <Users size={12} /> Team
                </>
              )}
            </span>
          </div>
        </div>
        <div className="pc-facts">
          <Badge tone={p.isOnline ? "success" : "neutral"}>{p.isOnline ? "Online" : "Offline"}</Badge>
          <span className={"pc-rating" + (p.rating === null ? " new" : "")}>
            <Star size={13} fill={p.rating !== null ? "currentColor" : "none"} />
            {p.rating !== null ? `${p.rating.toFixed(1)} · ${p.reviewCount}` : "New"}
          </span>
          <span>
            <MapPin size={13} /> {p.distanceKm !== null ? `${p.distanceKm.toFixed(1)} km` : cityLabel(p.city)}
          </span>
          {p.experienceYears > 0 && <span>{p.experienceYears} yrs</span>}
          {p.matchScore !== undefined && (
            <span className="match" title="Recommendation score">
              <Sparkles size={12} /> {Math.round(p.matchScore)}% match
            </span>
          )}
        </div>
        {!compact && <p className="muted small clamp-2">{p.description}</p>}
        <div className="provider-card-foot">
          {offer ? (
            <span className="row small" style={{ gap: 8 }}>
              <span className="pc-offer-icon">
                <OfferIcon size={15} />
              </span>
              {offer.name}
              {p.offerings.length > 1 && <span className="muted">+{p.offerings.length - 1}</span>}
            </span>
          ) : (
            <span />
          )}
          <span className="pc-price">
            <small>from</small> {offer ? money(offer.inspectionFee) : "—"}
          </span>
        </div>
      </Link>
      {user?.role === "CUSTOMER" && (
        <div className="provider-save">
          <FavoriteButton id={p.id} />
        </div>
      )}
    </div>
  );
}
