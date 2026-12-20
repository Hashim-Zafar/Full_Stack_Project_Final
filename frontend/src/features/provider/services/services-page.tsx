import { useState } from "react";
import { Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { useAllPages } from "../../../hooks/use-all-pages";
import { useAction } from "../../../hooks/use-action";
import type { CatalogService, ProviderOffering } from "../../../types";
import { AsyncBlock, Badge, Card, ConfirmDialog, EmptyState, PageHeader, useToast } from "../../../components/ui";
import { money, priceRange } from "../../../utils/format";
import { useOfferings } from "../shared/use-offerings";
import { useProvider } from "../provider-context";
import { OfferingForm } from "./offering-form";

/** The provider’s services and prices (inspection fee + typical range). */
export function ServicesPage() {
  const { reload: reloadProfile, isTeam } = useProvider();
  const offerings = useOfferings();
  const catalog = useAllPages<CatalogService>("/services");
  const toast = useToast();
  const action = useAction({ onSuccess: () => (offerings.reload(), reloadProfile()) });
  const [editing, setEditing] = useState<ProviderOffering | "new" | null>(null);
  const [removing, setRemoving] = useState<ProviderOffering | null>(null);
  const offered = new Set(offerings.data.map((o) => o.serviceId));
  const available = catalog.data.filter((s) => s.isActive && !offered.has(s.id));

  return (
    <div className="stack-lg">
      <PageHeader
        title="Services & pricing"
        description="What customers can book you for. Removing a service is blocked while you have active jobs for it."
        actions={
          <button className="btn primary" disabled={!available.length} onClick={() => (action.clear(), setEditing("new"))}>
            <Plus size={16} /> Add service
          </button>
        }
      />
      <AsyncBlock
        loading={offerings.loading}
        error={offerings.error}
        retry={offerings.reload}
        hasData={offerings.data.length > 0}
        empty={
          <Card>
            <EmptyState icon={Wrench} title="No services yet">
              Add at least one service to appear in search and go online.
            </EmptyState>
          </Card>
        }
      >
        <div className="grid-auto">
          {offerings.data.map((o) => (
            <Card key={o.id}>
              <div className="row spread">
                <span className="eyebrow">{o.service.category?.name}</span>
                {!o.service.isActive && <Badge tone="warn">Disabled by platform</Badge>}
              </div>
              <h3 style={{ margin: "6px 0 12px" }}>{o.service.name}</h3>
              <div className="line">
                <span>Inspection fee</span>
                <b className="num">{money(o.inspectionFee)}</b>
              </div>
              <div className="line">
                <span>Typical price</span>
                <span className="num">{priceRange(o.minPrice, o.maxPrice) ?? "Not set"}</span>
              </div>
              <div className="row end" style={{ marginTop: 12 }}>
                <button className="btn quiet sm" onClick={() => (action.clear(), setEditing(o))}>
                  <Pencil size={14} /> Edit
                </button>
                <button className="btn danger sm" onClick={() => (action.clear(), setRemoving(o))}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </Card>
          ))}
        </div>
      </AsyncBlock>
      {editing && (
        <OfferingForm
          offering={editing === "new" ? undefined : editing}
          available={available}
          busy={action.busy}
          error={action.error}
          onClose={() => setEditing(null)}
          onSubmit={async (v) => {
            const isNew = editing === "new";
            const body = { inspectionFee: v.inspectionFee, minPrice: v.minPrice, maxPrice: v.maxPrice, ...(isNew ? { serviceId: v.serviceId } : {}) };
            const ok = !!(await action.run(isNew ? "/providers/me/services" : `/providers/me/services/${editing.id}`, isNew ? "POST" : "PATCH", body));
            if (ok) toast(isNew ? "Service added." : "Prices updated.");
            return ok;
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.service.name}?`}
          description={isTeam ? "Customers can no longer book it and matching employee skills are removed. You may go offline if no qualified service remains." : "Customers can no longer book it. You go offline if no active service remains."}
          danger
          confirmLabel="Remove service"
          busy={action.busy}
          error={action.error}
          onConfirm={async () => {
            const ok = !!(await action.run(`/providers/me/services/${removing.id}`, "DELETE"));
            if (ok) toast("Service removed.");
            return ok;
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
