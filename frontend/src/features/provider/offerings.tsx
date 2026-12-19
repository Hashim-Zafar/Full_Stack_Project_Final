import { useState } from "react";
import { useCollection } from "../../api/use-collection";
import { useMutation } from "../../api/use-mutation";
import { Card } from "../../components/ui";
import { Feedback, ResourceState } from "../../components/portal-ui";
import type { ProviderOffering, CatalogService } from "../../types/portal";
import { money } from "../../utils/format";
function OfferingForm({
  item,
  services,
  onDone,
}: {
  item?: ProviderOffering;
  services: CatalogService[];
  onDone: () => void;
}) {
  const m = useMutation(onDone);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const minor = (k: string) =>
          f.get(k) === "" ? null : Math.round(Number(f.get(k)) * 100);
        void m.run(
          "/providers/me/services" + (item ? "/" + item.id : ""),
          item ? "PATCH" : "POST",
          {
            ...(item ? {} : { serviceId: f.get("serviceId") }),
            inspectionFee: minor("fee") ?? 0,
            minPrice: minor("min"),
            maxPrice: minor("max"),
          },
        );
      }}
    >
      {!item && (
        <label>
          Service
          <select name="serviceId" required>
            <option value="">Choose service</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid3">
        <label>
          Inspection fee (PKR)
          <input
            name="fee"
            type="number"
            min={0}
            max={21474836.47}
            step=".01"
            required
            defaultValue={item ? item.inspectionFee / 100 : 0}
          />
        </label>
        <label>
          Minimum estimate (PKR)
          <input
            name="min"
            type="number"
            min={0}
            max={21474836.47}
            step=".01"
            defaultValue={item?.minPrice != null ? item.minPrice / 100 : ""}
          />
        </label>
        <label>
          Maximum estimate (PKR)
          <input
            name="max"
            type="number"
            min={0}
            max={21474836.47}
            step=".01"
            defaultValue={item?.maxPrice != null ? item.maxPrice / 100 : ""}
          />
        </label>
      </div>
      <Feedback {...m} />
      <button className="btn lime" disabled={m.busy}>
        {item ? "Save prices" : "Add service"}
      </button>
    </form>
  );
}
export function Offerings() {
  const items = useCollection<ProviderOffering>("/providers/me/services"),
    catalog = useCollection<CatalogService>("/services"),
    [edit, setEdit] = useState<string | null>(null),
    [adding, setAdding] = useState(false);
  const m = useMutation(items.reload);
  const available = catalog.data.filter(
    (s) => !items.data.some((o) => o.serviceId === s.id),
  );
  return (
    <Card>
      <div className="row spread wrap">
        <h2>My offered services</h2>
        <button className="btn lime" onClick={() => setAdding((v) => !v)}>
          {adding ? "Close form" : "Add service"}
        </button>
      </div>
      <ResourceState {...items} retry={items.reload} />
      <ResourceState {...catalog} retry={catalog.reload} />
      <Feedback {...m} />
      {adding && (
        <OfferingForm
          services={available}
          onDone={() => {
            items.reload();
            setAdding(false);
          }}
        />
      )}
      {items.data.map((o) => (
        <div key={o.id} className="line stack">
          <div className="row spread wrap">
            <div>
              <b>{o.service.name}</b>
              <p className="muted">
                Inspection: {money(o.inspectionFee)} · Estimate:{" "}
                {o.minPrice !== null ? money(o.minPrice) : "Unspecified"} –{" "}
                {o.maxPrice !== null ? money(o.maxPrice) : "Unspecified"}
              </p>
            </div>
            <div className="row">
              <button
                className="btn ghost"
                onClick={() => setEdit(edit === o.id ? null : o.id)}
              >
                Edit
              </button>
              <button
                className="btn danger"
                disabled={m.busy}
                onClick={() => {
                  if (confirm("Remove this service from your offerings?"))
                    void m.run("/providers/me/services/" + o.id, "DELETE");
                }}
              >
                Remove
              </button>
            </div>
          </div>
          {edit === o.id && (
            <OfferingForm
              item={o}
              services={[]}
              onDone={() => {
                items.reload();
                setEdit(null);
              }}
            />
          )}
        </div>
      ))}
      {!items.loading && !items.data.length && (
        <p className="muted">
          Add an active service to become available for requests.
        </p>
      )}
    </Card>
  );
}
