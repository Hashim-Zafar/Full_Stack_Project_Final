import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck, CheckCircle2, MapPin, Search, ShieldCheck, Star, Timer } from "lucide-react";
import type { CatalogService } from "../../types";
import { CITIES } from "../../constants/places";
import { serviceIcon } from "../../utils/service-icon";

/** Headline, search and an illustrative preview of the booking experience. */
export function HeroSection({ services }: { services: CatalogService[] }) {
  const navigate = useNavigate();
  const [serviceId, setServiceId] = useState("");
  const [city, setCity] = useState("ISLAMABAD");
  return (
    <section className="lp-hero">
      <div className="lp-hero-inner">
        <div className="lp-hero-copy">
          <span className="lp-kicker">
            <span className="pulse" /> Now serving Islamabad &amp; Rawalpindi
          </span>
          <h1>
            Help at home,
            <br />
            <span className="lp-highlight">right on time.</span>
          </h1>
          <p className="lp-lead">Book verified plumbers, electricians and mechanics in minutes. Track every step, approve the price before work starts, and pay only when it’s done.</p>
          <form
            className="lp-search"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/discover?serviceId=${serviceId}&city=${city}`);
            }}
          >
            <label className="lp-search-field">
              <span>What do you need?</span>
              <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                <option value="">All services</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="lp-search-field">
              <span>Where?</span>
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                {CITIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn primary lg">
              <Search size={18} /> Search
            </button>
          </form>
          {services.length > 0 && (
            <div className="lp-quick">
              <span className="muted small">Popular:</span>
              {services.slice(0, 4).map((s) => {
                const Icon = serviceIcon(s.name);
                return (
                  <button key={s.id} type="button" className="lp-quick-chip" onClick={() => navigate(`/discover?serviceId=${s.id}&city=${city}`)}>
                    <Icon size={14} /> {s.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lp-preview" aria-label="Illustration of the Haazir booking experience">
          <div className="lp-blob" aria-hidden="true" />
          <div className="lp-card lp-card-provider">
            <span className="avatar square lime">AK</span>
            <div className="grow">
              <strong>Sample Plumbing Co.</strong>
              <span className="row small muted" style={{ gap: 6 }}>
                <BadgeCheck size={14} className="lime-ink" /> Verified · <MapPin size={13} /> 1.2 km
              </span>
            </div>
            <span className="lp-rating">
              <Star size={13} fill="currentColor" /> 4.9
            </span>
          </div>
          <div className="lp-card lp-card-tracker on-dark">
            <div className="row spread">
              <span className="eyebrow" style={{ color: "#9aa095" }}>
                Booking tracker
              </span>
              <span className="badge lime">On the way</span>
            </div>
            <strong className="lp-tracker-title">Kitchen tap leak</strong>
            <div className="tracker" style={{ ["--steps" as string]: 4 }}>
              {["Requested", "Accepted", "On the way", "Work"].map((s, i) => (
                <div key={s} className={"step " + (i < 2 ? "done" : i === 2 ? "current" : "")}>
                  <span>{s}</span>
                </div>
              ))}
            </div>
            <span className="row small" style={{ gap: 6, color: "#c3c9bd" }}>
              <Timer size={14} /> Technician assigned · live status
            </span>
          </div>
          <div className="lp-card lp-card-quote">
            <span className="eyebrow">Quotation</span>
            <div className="line">
              <span>Replace cartridge</span>
              <b className="num">Rs 1,800</b>
            </div>
            <div className="line">
              <span>Fittings × 2</span>
              <b className="num">Rs 600</b>
            </div>
            <div className="row spread" style={{ marginTop: 6 }}>
              <strong>Approve before work</strong>
              <CheckCircle2 size={20} className="lime-ink" />
            </div>
          </div>
          <span className="lp-preview-note">Illustration · sample data</span>
        </div>
      </div>
      <div className="lp-trust">
        <span>
          <BadgeCheck size={16} /> Every provider approved by a platform manager
        </span>
        <span>
          <ShieldCheck size={16} /> Disputes reviewed by the platform
        </span>
        <span>
          <CheckCircle2 size={16} /> No work without your approved quote
        </span>
      </div>
    </section>
  );
}
