import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Wrench,
  Car,
  Plug,
  Droplets,
  House,
  Clock,
  Users,
} from "lucide-react";
import { useResource } from "../../api/use-resource";
import { useAuth } from "../auth/auth-context";
import { homeFor } from "../../app/role-routes";
import type { Page, Service, Provider } from "../../types/api";
import { Avatar, Card, Verified, ErrorBox, Loading } from "../../components/ui";
import { money } from "../../utils/format";
const iconFor = (name: string) =>
  /plumb|water/i.test(name)
    ? Droplets
    : /electric|wiring/i.test(name)
      ? Plug
      : /car|mechanic|road/i.test(name)
        ? Car
        : Wrench;
export function HomePage() {
  const { user } = useAuth(),
    services = useResource<Page<Service>>("/services?limit=100"),
    providers = useResource<Page<Provider>>("/providers?limit=3");
  const start = user ? homeFor(user.role) : "/discover";
  return (
    <>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="stack">
            <div className="row">
              <MapPin size={18} />
              <span>Islamabad & Rawalpindi</span>
            </div>
            <h1>
              Life breaks.
              <br />
              <span>We fix it.</span>
            </h1>
            <p>
              Find verified local professionals for your home, your car, and the
              people you care about.
            </p>
            <div className="row wrap">
              <Link className="btn lime" to={start}>
                Find a professional <ArrowRight size={20} />
              </Link>
              <a href="#services" className="btn home-outline">
                Explore services
              </a>
            </div>
          </div>
          <div className="hero-services">
            <div className="hero-tile lime-tile">
              <House size={48} />
              <h2>Help at home</h2>
              <p>Repairs, maintenance and everyday jobs.</p>
            </div>
            <div className="hero-tile dark-tile">
              <Car size={48} />
              <h2>Help on the road</h2>
              <p>Connect with a nearby mechanic.</p>
            </div>
            <div className="hero-tile white-tile">
              <ShieldCheck size={35} />
              <h2>Verified professionals</h2>
              <p>Admin-reviewed demo profiles.</p>
            </div>
          </div>
        </div>
      </section>
      <main className="container stack home-sections">
        <section id="services" className="stack">
          <div className="row spread wrap">
            <div>
              <h2>What can we fix today?</h2>
              <p className="muted">Browse the active service catalog.</p>
            </div>
            <Link to={start}>
              Find services <ArrowUpRight size={16} />
            </Link>
          </div>
          <ErrorBox message={services.error} retry={services.reload} />
          {services.loading ? (
            <Loading />
          ) : (
            <div className="service-grid">
              {services.data?.items.map((s) => {
                const Icon = iconFor(s.name);
                return (
                  <Link
                    className="service-tile"
                    key={s.id}
                    to={
                      user && user.role !== "CUSTOMER"
                        ? start
                        : "/discover?serviceId=" + s.id
                    }
                  >
                    <Icon size={28} />
                    <strong>{s.name}</strong>
                    <ArrowUpRight size={18} />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
        <section className="family-feature">
          <Users size={48} />
          <div>
            <h2>Be there, even when you're far away.</h2>
            <p>
              Book help for your parents or family. Choose their service
              address, approve the quotation and follow the job from wherever
              you are.
            </p>
          </div>
          <Link className="btn lime" to={start}>
            Book for family
          </Link>
        </section>
        <section className="stack">
          <h2>How it works</h2>
          <div className="service-grid">
            {[
              {
                Icon: MapPin,
                title: "Choose a service",
                text: "Tell us what and where help is needed.",
              },
              {
                Icon: ShieldCheck,
                title: "Select a professional",
                text: "Compare verified providers, fees and ratings.",
              },
              {
                Icon: Clock,
                title: "Approve & track",
                text: "Review the quotation and confirm the completed work.",
              },
            ].map(({ Icon, title, text }) => (
              <Card key={title}>
                <Icon size={28} />
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </Card>
            ))}
          </div>
        </section>
        <section className="stack">
          <h2>Meet local professionals</h2>
          <ErrorBox message={providers.error} />
          {providers.loading ? (
            <Loading />
          ) : (
            <div className="service-grid">
              {providers.data?.items.map((p) => (
                <Card key={p.id}>
                  <div className="row">
                    <Avatar name={p.name} />
                    <div>
                      <h3>{p.name}</h3>
                      <p className="muted">{p.city}</p>
                    </div>
                  </div>
                  <Verified />
                  <p>{p.offerings.map((o) => o.name).join(", ")}</p>
                  <p>
                    {p.offerings[0] &&
                      money(p.offerings[0].inspectionFee) + " inspection"}
                  </p>
                  <Link
                    to={
                      user && user.role !== "CUSTOMER"
                        ? start
                        : "/providers/" + p.id
                    }
                  >
                    View profile →
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </section>
        <section className="family-feature">
          <Wrench size={42} />
          <div>
            <h2>Offer your expertise.</h2>
            <p>
              Join as a service provider and submit a fictional verification
              document for admin review.
            </p>
          </div>
          <Link className="btn lime" to="/register?role=PROVIDER">
            Become a provider
          </Link>
        </section>
      </main>
      <footer className="home-footer">
        <div className="container row spread wrap">
          <strong>haazir</strong>
          <span>Islamabad & Rawalpindi · University demonstration</span>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </>
  );
}
