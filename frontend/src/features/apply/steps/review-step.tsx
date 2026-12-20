import { useAllPages } from "../../../hooks/use-all-pages";
import type { CatalogService } from "../../../types";
import { HoursSummary } from "../../../components/schedule/hours-summary";
import { cityLabel } from "../../../constants/places";
import { documentLabel } from "../../../constants/documents";
import { money } from "../../../utils/format";
import type { StepProps } from "./step-props";

export function ReviewStep({ draft, goTo }: Omit<StepProps, "set" | "errors"> & { goTo: (step: number) => void }) {
  const catalog = useAllPages<CatalogService>("/services");
  const name = (id: string) => catalog.data.find((s) => s.id === id)?.name ?? "Service";
  const Section = ({ title, step, children }: { title: string; step: number; children: React.ReactNode }) => (
    <div className="review-block">
      <div className="row spread">
        <span className="eyebrow">{title}</span>
        <button type="button" className="link-btn small" onClick={() => goTo(step)}>
          Edit
        </button>
      </div>
      {children}
    </div>
  );
  return (
    <div className="stack">
      <Section title="Account" step={0}>
        <dl className="kv">
          <dt>Name</dt>
          <dd>{draft.name}</dd>
          <dt>Email</dt>
          <dd>{draft.email}</dd>
          <dt>Phone</dt>
          <dd>{draft.phone}</dd>
        </dl>
      </Section>
      <Section title="Business" step={1}>
        <dl className="kv">
          <dt>Type</dt>
          <dd>{draft.businessType === "TEAM" ? `Team · ${draft.businessName}` : "Independent professional"}</dd>
          <dt>Experience</dt>
          <dd>{draft.experienceYears} years</dd>
          <dt>About</dt>
          <dd>{draft.description}</dd>
        </dl>
      </Section>
      <Section title="Location" step={2}>
        <dl className="kv">
          <dt>Address</dt>
          <dd>
            {draft.businessAddress}, {cityLabel(draft.city)}
          </dd>
          <dt>Service radius</dt>
          <dd>{draft.serviceRadiusKm} km</dd>
        </dl>
      </Section>
      <Section title="Services & pricing" step={3}>
        {draft.services.map((s) => (
          <div className="line" key={s.serviceId}>
            <span>{name(s.serviceId)}</span>
            <span className="num small">
              Inspection {money(s.inspectionFee)}
              {(s.minPrice !== null || s.maxPrice !== null) && ` · ${s.minPrice !== null ? money(s.minPrice) : "…"}–${s.maxPrice !== null ? money(s.maxPrice) : "…"}`}
            </span>
          </div>
        ))}
      </Section>
      <Section title="Working hours" step={4}>
        <HoursSummary slots={draft.workingHours} />
      </Section>
      <Section title="Documents" step={5}>
        {Object.entries(draft.documents)
          .filter(([, f]) => f)
          .map(([t, f]) => (
            <div className="line" key={t}>
              <span>{documentLabel(t)}</span>
              <span className="muted small truncate">{f!.name}</span>
            </div>
          ))}
      </Section>
    </div>
  );
}
