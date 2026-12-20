import { useAuth } from "../../auth/auth-context";
import { FavoriteButton } from "../shared/favorite-button";
import { Link, useLocation } from "react-router-dom";
import { MapPin, Sparkles, Users } from "lucide-react";
import type { PublicProvider } from "../../../types";
import { Avatar, Badge, Stars } from "../../../components/ui";
import { cityLabel } from "../../../constants/places";
import { money } from "../../../utils/format";

export const providerDisplayName = (p: Pick<PublicProvider, "name" | "businessName" | "businessType">) =>
  p.businessType === "TEAM" && p.businessName ? p.businessName : p.name;

/** Discovery result card. Shows only public provider data. */
export function ProviderCard({ provider: p, serviceId, compact }: { provider: PublicProvider; serviceId?: string; compact?: boolean }) {
  const { user } = useAuth();
  const { state } = useLocation();
  const name = providerDisplayName(p);
  const offer = p.offerings.find((o) => o.serviceId === serviceId) ?? p.offerings[0];
  return (
    <div className="provider-card-wrap">
    <Link state={state} className="provider-card" to={`/providers/${p.id}${serviceId ? `?serviceId=${serviceId}` : ""}`}>
      <div className="row-top">
        <Avatar name={name} square lime={p.businessType === "TEAM"} />
        <div className="grow">
          <div className="row spread">
            <strong className="truncate">{name}</strong>
            {p.matchScore !== undefined && (
              <span className="match" title="Recommendation score">
                <Sparkles size={13} /> {Math.round(p.matchScore)}
              </span>
            )}
          </div>
          <div className="row wrap small muted" style={{ gap: "4px 10px" }}>
            {p.rating !== null ? (
              <span className="row" style={{ gap: 4 }}>
                <Stars value={p.rating} size={12} /> {p.rating.toFixed(1)} ({p.reviewCount})
              </span>
            ) : (
              <span>New provider</span>
            )}
            <span className="row" style={{ gap: 4 }}>
              <MapPin size={12} />
              {p.distanceKm !== null ? `${p.distanceKm.toFixed(1)} km` : cityLabel(p.city)}
            </span>
          </div>
        </div>
      </div>
      {!compact && <p className="muted small clamp-2">{p.description}</p>}
      <div className="row wrap" style={{ gap: 6 }}>
        {p.businessType === "TEAM" && (
          <Badge tone="dark" plain>
            <Users size={12} /> Team
          </Badge>
        )}
        <Badge tone={p.isOnline ? "success" : "neutral"}>{p.isOnline ? "Online now" : "Offline"}</Badge>
        {p.experienceYears > 0 && <Badge plain>{p.experienceYears} yrs exp.</Badge>}
      </div>
      {offer && (
        <div className="provider-card-foot">
          <span className="small">{offer.name}</span>
          <span className="num small strong">from {money(offer.inspectionFee)}</span>
        </div>
      )}
    </Link>
    {user?.role === "CUSTOMER" && <div className="provider-save"><FavoriteButton id={p.id} text /></div>}
    </div>
  );
}
