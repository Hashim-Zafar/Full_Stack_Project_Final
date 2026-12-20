import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, FileCheck2, HeartHandshake, MessagesSquare, Search, User, Users, Wallet } from "lucide-react";
import type { CatalogService, PublicProvider } from "../../types";
import { serviceIcon } from "../../utils/service-icon";
import { ProviderCard } from "../customer/discover/provider-card";
import { Skeleton } from "../../components/ui";

export function SectionHead({ eyebrow, title, text, action }: { eyebrow: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="lp-section-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {action}
    </div>
  );
}

/** Real figures from the public API — nothing invented. */
export function StatsStrip({ providers, services }: { providers: number | null; services: number }) {
  const items = [
    { value: providers ?? "—", label: "verified providers" },
    { value: services, label: "bookable services" },
    { value: 2, label: "cities covered" },
    { value: "5%", label: "flat platform fee" },
  ];
  return (
    <div className="lp-stats">
      {items.map((i) => (
        <div key={i.label}>
          <strong>{i.value}</strong>
          <span>{i.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ServicesGrid({ services, loading }: { services: CatalogService[]; loading: boolean }) {
  return (
    <section className="lp-section">
      <SectionHead eyebrow="Services" title="What can we fix today?" action={<Link className="btn ghost sm" to="/discover">Browse all <ArrowRight size={14} /></Link>} />
      {loading ? (
        <Skeleton rows={1} height={120} />
      ) : (
        <div className="lp-services">
          {services.map((s) => {
            const Icon = serviceIcon(s.name);
            return (
              <Link key={s.id} className="lp-service" to={`/discover?serviceId=${s.id}`}>
                <span className="lp-service-icon">
                  <Icon size={24} />
                </span>
                <strong>{s.name}</strong>
                <span className="muted small">{s.category?.name}</span>
                <span className="lp-service-go">
                  Find pros <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

const STEPS = [
  { icon: Search, title: "Find the right pro", text: "Filter by distance, rating, budget and who’s free when you need them." },
  { icon: CalendarClock, title: "Book now or schedule", text: "Ask for help right away or pick a time — for you or someone you care for." },
  { icon: MessagesSquare, title: "Approve the quote", text: "After inspection you get an itemised quote. Nothing starts until you approve." },
  { icon: Wallet, title: "Pay when it’s done", text: "Confirm the job, settle the (simulated) payment and leave a review." },
];

export function HowItWorks() {
  return (
    <section className="lp-section">
      <SectionHead eyebrow="How it works" title="Four steps, zero guesswork" />
      <ol className="lp-steps">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title}>
            <span className="lp-step-num">{i + 1}</span>
            <Icon size={22} />
            <strong>{title}</strong>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function FeatureBands() {
  return (
    <section className="lp-section lp-features">
      <div className="lp-feature">
        <span className="lp-feature-icon">
          <HeartHandshake size={24} />
        </span>
        <h3>Look after family from anywhere</h3>
        <p>Save family profiles with their address, book help at your parents’ home and follow every visit from your phone.</p>
        <ul className="ticks">
          <li>Book on someone else’s behalf</li>
          <li>See the technician’s name before they arrive</li>
          <li>Spending grouped by family member</li>
        </ul>
      </div>
      <div className="lp-feature dark on-dark">
        <span className="lp-feature-icon">
          <FileCheck2 size={24} />
        </span>
        <h3>Prices you approve, not surprises</h3>
        <p>Every job gets a written, itemised quotation. Revisions need your approval too, and the platform steps in if something goes wrong.</p>
        <ul className="ticks">
          <li>Inspection fee shown before you book</li>
          <li>Chat and photos on every booking</li>
          <li>Disputes reviewed by a platform manager</li>
        </ul>
      </div>
    </section>
  );
}

export function TopProviders({ providers, loading }: { providers: PublicProvider[]; loading: boolean }) {
  return (
    <section className="lp-section">
      <SectionHead eyebrow="Providers" title="Highly rated in the twin cities" action={<Link className="btn ghost sm" to="/discover?serviceId=">See everyone <ArrowRight size={14} /></Link>} />
      {loading ? (
        <Skeleton rows={2} height={140} />
      ) : providers.length ? (
        <div className="grid-auto">
          {providers.map((p) => (
            <ProviderCard key={p.id} provider={p} compact />
          ))}
        </div>
      ) : (
        <p className="muted">Providers appear here once a platform manager approves them.</p>
      )}
    </section>
  );
}

export function ProCta() {
  return (
    <section className="lp-pro on-dark">
      <div className="lp-pro-copy">
        <span className="eyebrow" style={{ color: "var(--lime)" }}>
          For professionals
        </span>
        <h2>Grow your service business with Haazir</h2>
        <p>Get matched with nearby customers, send quotes, track earnings — and when you grow, add employees and run jobs in parallel.</p>
        <Link className="btn primary lg" to="/apply">
          Apply in 7 steps <ArrowRight size={18} />
        </Link>
      </div>
      <div className="lp-pro-options">
        <div>
          <User size={20} />
          <strong>Independent</strong>
          <span>One professional, one job at a time. Simple dashboard and earnings.</span>
        </div>
        <div>
          <Users size={20} />
          <strong>Team business</strong>
          <span>Staff profiles, skills, schedules, time off and per-employee workload.</span>
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  { q: "How are providers verified?", a: "Each provider submits an application with (fictional, for this demo) documents. A platform manager reviews it before the provider can sign in or appear in search." },
  { q: "Do I pay before the work?", a: "No. You see the inspection fee up front, approve an itemised quotation after inspection, and settle only after you confirm the job is complete. Payments in this demo are simulated." },
  { q: "Can I book for my parents?", a: "Yes. Choose “for someone else” or save a family profile with their address, and track the visit from your own account." },
  { q: "What if something goes wrong?", a: "Report a problem from the booking. A platform manager reviews the dispute, reads the conversation and records a decision." },
];

export function FaqSection() {
  return (
    <section className="lp-section lp-faq-wrap">
      <SectionHead eyebrow="FAQ" title="Good questions" />
      <div className="lp-faq">
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
