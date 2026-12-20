import { Check } from "lucide-react";
import { useAllPages } from "../../../hooks/use-all-pages";
import type { CatalogService } from "../../../types";
import { AsyncBlock, Field, MoneyInput } from "../../../components/ui";
import { offeringError } from "../../../validation/application";
import { err, type StepProps } from "./step-props";

export function ServicesStep({ draft, set, errors }: StepProps) {
  const catalog = useAllPages<CatalogService>("/services");
  const active = catalog.data.filter((s) => s.isActive);
  const groups = [...new Set(active.map((s) => s.category?.name ?? "Other"))];
  const chosen = (id: string) => draft.services.find((s) => s.serviceId === id);
  const toggle = (id: string) =>
    set({
      services: chosen(id) ? draft.services.filter((s) => s.serviceId !== id) : [...draft.services, { serviceId: id, inspectionFee: 50000, minPrice: null, maxPrice: null }],
    });
  const patch = (id: string, p: Partial<(typeof draft.services)[number]>) => set({ services: draft.services.map((s) => (s.serviceId === id ? { ...s, ...p } : s)) });

  return (
    <AsyncBlock loading={catalog.loading} error={catalog.error} retry={catalog.reload} hasData={active.length > 0} empty={<p className="muted">No services are open for applications yet.</p>}>
      <div className="stack">
        <p className="muted small">Pick what you offer and set your prices. The inspection fee is charged for the first visit; the price range helps customers compare.</p>
        {err(errors, "services") && <span className="field-error">{errors.services}</span>}
        {groups.map((g) => (
          <div key={g} className="stack-sm">
            <span className="eyebrow">{g}</span>
            {active
              .filter((s) => (s.category?.name ?? "Other") === g)
              .map((s) => {
                const o = chosen(s.id);
                const lineError = o ? offeringError(o) : null;
                return (
                  <div key={s.id} className={"offer-pick" + (o ? " on" : "")}>
                    <button type="button" className="offer-toggle" aria-pressed={!!o} onClick={() => toggle(s.id)}>
                      <span className="tick">{o && <Check size={14} />}</span>
                      <strong>{s.name}</strong>
                      {s.description && <span className="muted small truncate">{s.description}</span>}
                    </button>
                    {o && (
                      <div className="form-grid offer-prices">
                        <Field label="Inspection fee">
                          <MoneyInput required value={o.inspectionFee} onChange={(v) => patch(s.id, { inspectionFee: v })} />
                        </Field>
                        <div className="grid-2">
                          <Field label="Min price">
                            <MoneyInput placeholder="Optional" value={o.minPrice} onChange={(v) => patch(s.id, { minPrice: v })} />
                          </Field>
                          <Field label="Max price">
                            <MoneyInput placeholder="Optional" value={o.maxPrice} onChange={(v) => patch(s.id, { maxPrice: v })} />
                          </Field>
                        </div>
                        {lineError && <span className="field-error full">{lineError}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        ))}
      </div>
    </AsyncBlock>
  );
}
