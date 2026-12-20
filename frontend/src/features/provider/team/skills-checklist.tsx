import { Check } from "lucide-react";
import type { ProviderOffering } from "../../../types";

/** Employee skills are limited to services the business itself offers. */
export function SkillsChecklist({ offerings, value, onChange }: { offerings: ProviderOffering[]; value: string[]; onChange: (ids: string[]) => void }) {
  if (!offerings.length) return <p className="muted small">Add a service under “Services & pricing” first.</p>;
  return (
    <div className="chips" role="group" aria-label="Skills">
      {offerings.map((o) => {
        const on = value.includes(o.serviceId);
        return (
          <button type="button" key={o.serviceId} className="chip-toggle" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o.serviceId) : [...value, o.serviceId])}>
            {on && <Check size={13} />} {o.service.name}
          </button>
        );
      })}
    </div>
  );
}
