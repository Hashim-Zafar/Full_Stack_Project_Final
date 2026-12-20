import { useState } from "react";
import type { CatalogService, ProviderOffering } from "../../../types";
import { ActionFeedback, Field, Modal, MoneyInput } from "../../../components/ui";
import { offeringError } from "../../../validation/application";

type Values = { serviceId: string; inspectionFee: number | null; minPrice: number | null; maxPrice: number | null };

/** Create (choose a catalog service) or edit prices of an offering. */
export function OfferingForm({
  offering,
  available,
  busy,
  error,
  onSubmit,
  onClose,
}: {
  offering?: ProviderOffering;
  available: CatalogService[];
  busy: boolean;
  error: string;
  onSubmit: (v: Values) => Promise<boolean>;
  onClose: () => void;
}) {
  const [v, setV] = useState<Values>({
    serviceId: offering?.serviceId ?? available[0]?.id ?? "",
    inspectionFee: offering?.inspectionFee ?? 50000,
    minPrice: offering?.minPrice ?? null,
    maxPrice: offering?.maxPrice ?? null,
  });
  const [local, setLocal] = useState("");
  return (
    <Modal title={offering ? `Edit ${offering.service.name}` : "Add a service"} description="Prices in rupees. Customers see the inspection fee and your typical range." onClose={onClose}>
      <form
        className="stack"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const problem = (!v.serviceId ? "Choose a service." : null) || offeringError(v);
          if (problem) return setLocal(problem);
          setLocal("");
          if (await onSubmit(v)) onClose();
        }}
      >
        {!offering && (
          <Field label="Service">
            <select value={v.serviceId} onChange={(e) => setV({ ...v, serviceId: e.target.value })}>
              {available.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.category?.name ? `${s.category.name} · ` : ""}
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Inspection fee">
          <MoneyInput required value={v.inspectionFee} onChange={(inspectionFee) => setV({ ...v, inspectionFee })} />
        </Field>
        <div className="form-grid">
          <Field label="Typical minimum" hint="Optional">
            <MoneyInput value={v.minPrice} onChange={(minPrice) => setV({ ...v, minPrice })} />
          </Field>
          <Field label="Typical maximum" hint="Optional">
            <MoneyInput value={v.maxPrice} onChange={(maxPrice) => setV({ ...v, maxPrice })} />
          </Field>
        </div>
        <ActionFeedback error={local || error} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Saving…" : offering ? "Save prices" : "Add service"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
