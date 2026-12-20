import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BadgeCheck, CalendarClock, MessagesSquare, Search, ShieldCheck, Users, Wallet } from "lucide-react";
import { useAllPages } from "../../hooks/use-all-pages";
import { useResource } from "../../hooks/use-resource";
import type { CatalogService, Page, PublicProvider } from "../../types";
import { CITIES } from "../../constants/places";
import { useAuth } from "../auth/auth-context";
import { ProviderCard } from "../customer/discover/provider-card";
import { Skeleton } from "../../components/ui";

const HOW = [
  { icon: Search, title: "Find the right pro", text: "Filter by distance, rating, budget and real-time availability." },
  { icon: CalendarClock, title: "Book now or later", text: "Request immediate help or schedule a slot — for you or a family member." },
  { icon: MessagesSquare, title: "Approve the quote", text: "Chat with your provider and approve a written quotation before work starts." },
  { icon: Wallet, title: "Pay when done", text: "Confirm completion, settle (simulated) payment and leave a review." },
];

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const services = useAllPages<CatalogService>("/services");
  const featured = useResource<Page<PublicProvider>>("/providers?sort=rating&limit=6");
  const [serviceId, setServiceId] = useState("");
  const [city, setCity] = useState("ISLAMABAD");

  return (
    <main>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="badge dark plain">Islamabad · Rawalpindi</span>
            <h1>
              Home repairs, <em>handled</em>.
            </h1>
            <p>Book verified plumbers, electricians and mechanics in the twin cities. Track every step, approve quotes up front and pay only when the job is done.</p>
            <form
              className="hero-search"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/discover?serviceId=${serviceId}&city=${city}`);
              }}
            >
              <label className="sr-only" htmlFor="hero-service">
                Service
              </label>
              <select id="hero-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                <option value="">Any service</option>
                {services.data
                  .filter((s) => s.isActive)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
              <label className="sr-only" htmlFor="hero-city">
                City
              </label>
              <select id="hero-city" value={city} onChange={(e) => setCity(e.target.value)}>
                {CITIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button className="btn primary lg">
                <Search size={18} /> Find help
              </button>
            </form>
            <div className="hero-points">
              <span>
                <BadgeCheck size={16} /> Manager-verified providers
              </span>
              <span>
                <ShieldCheck size={16} /> Disputes reviewed by the platform
              </span>
            </div>
          </div>
          <div className="hero-panel on-dark" aria-hidden="true">
            <div className="hero-ring" />
            <div className="hero-ticket">
              <span className="eyebrow" style={{ color: "#9aa095" }}>
                Booking tracker
              </span>
              <strong>Kitchen tap leak</strong>
              <div className="tracker" style={{ ["--steps" as string]: 4 }}>
                {["Requested", "Accepted", "On the way", "Work"].map((s, i) => (
                  <div key={s} className={"step " + (i < 2 ? "done" : i === 2 ? "current" : "")}>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
              <span className="muted small">Every booking shows its live status and assigned technician</span>
            </div>
          </div>
        </div>
      </section>

      <section className="page">
        <div className="section-head">
          <h2>Browse services</h2>
          <Link to="/discover" className="btn ghost sm">
            All providers <ArrowRight size={14} />
          </Link>
        </div>
        {services.loading ? (
          <Skeleton rows={1} />
        ) : (
          <div className="service-tiles">
            {services.data
              .filter((s) => s.isActive)
              .map((s) => (
                <Link key={s.id} className="service-tile" to={`/discover?serviceId=${s.id}`}>
                  <span className="eyebrow">{s.category?.name}</span>
                  <strong>{s.name}</strong>
                  <ArrowRight size={16} />
                </Link>
              ))}
          </div>
        )}

        <div className="section-head">
          <h2>Top-rated near you</h2>
        </div>
        {featured.loading ? (
          <Skeleton rows={2} height={140} />
        ) : featured.data?.items.length ? (
          <div className="grid-auto">
            {featured.data.items.map((p) => (
              <ProviderCard key={p.id} provider={p} compact />
            ))}
          </div>
        ) : (
          <p className="muted">Providers will appear here once approved.</p>
        )}

        <div className="section-head">
          <h2>How Haazir works</h2>
        </div>
        <div className="how-grid">
          {HOW.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="how-card">
              <span className="how-num mono">0{i + 1}</span>
              <Icon size={22} />
              <strong>{title}</strong>
              <p className="muted small">{text}</p>
            </div>
          ))}
        </div>

        {!user && (
          <div className="cta-band on-dark">
            <div>
              <span className="row" style={{ color: "var(--lime)" }}>
                <Users size={18} /> For professionals and teams
              </span>
              <h2>Grow your service business with Haazir</h2>
              <p>Independent or with a team of employees — manage jobs, staff schedules and earnings in one workspace.</p>
            </div>
            <Link className="btn primary lg" to="/apply">
              Apply as a provider <ArrowRight size={18} />
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
