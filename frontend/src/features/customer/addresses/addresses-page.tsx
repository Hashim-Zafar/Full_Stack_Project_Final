import { useState } from "react";
import { MapPinned, Pencil, Plus, Trash2 } from "lucide-react";
import { useAllPages } from "../../../hooks/use-all-pages";
import { useAction } from "../../../hooks/use-action";
import type { Address, Place } from "../../../types";
import { ActionFeedback, AsyncBlock, Card, ConfirmDialog, EmptyState, Field, Modal, PageHeader, useToast } from "../../../components/ui";
import { LocationPicker } from "../../../components/location/location-picker";
import { cityCenter, cityLabel } from "../../../constants/places";
import { firstError, focusFirstInvalid, pointError, required } from "../../../validation/common";

type Editing = { id?: string; label: string; place: Place };

export function AddressesPage() {
  const list = useAllPages<Address>("/addresses");
  const toast = useToast();
  const action = useAction({ onSuccess: list.reload });
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<Address | null>(null);
  const [formError, setFormError] = useState("");
  const [touched, setTouched] = useState(false);
  const errors = editing ? { label: required(editing.label, "Label", 1, 60), address: required(editing.place.address, "Address", 3, 300), point: pointError(editing.place.latitude, editing.place.longitude) } : {};

  const startNew = () => {
    const [latitude, longitude] = cityCenter("ISLAMABAD");
    setFormError("");
    setTouched(false);
    action.clear();
    setEditing({ label: "", place: { city: "ISLAMABAD", latitude, longitude, address: "" } });
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setTouched(true);
    const problem = firstError(...Object.values(errors));
    if (problem) { setFormError("Please fix the highlighted fields."); return focusFirstInvalid(e.currentTarget as HTMLFormElement); }
    setFormError("");
    const body = { label: editing.label.trim(), address: editing.place.address.trim(), city: editing.place.city, latitude: editing.place.latitude, longitude: editing.place.longitude };
    const ok = await action.run(editing.id ? `/addresses/${editing.id}` : "/addresses", editing.id ? "PATCH" : "POST", body);
    if (ok) {
      toast(editing.id ? "Address updated." : "Address saved.");
      setEditing(null);
    }
  }

  return (
    <main className="page narrow">
      <PageHeader
        title="Saved addresses"
        description="Reuse places when booking — your home, your parents’ house, the office."
        actions={
          <button className="btn primary" onClick={startNew}>
            <Plus size={16} /> Add address
          </button>
        }
      />
      <AsyncBlock
        loading={list.loading}
        error={list.error}
        retry={list.reload}
        hasData={list.data.length > 0}
        empty={
          <Card>
            <EmptyState icon={MapPinned} title="No saved addresses" action={<button className="btn primary sm" onClick={startNew}>Add your first address</button>}>
              Saved places appear as one-tap choices when you search or book.
            </EmptyState>
          </Card>
        }
      >
        <div className="grid-2">
          {list.data.map((a) => (
            <Card key={a.id}>
              <div className="row-top">
                <span className="empty-icon" style={{ width: 40, height: 40, borderRadius: 12 }}>
                  <MapPinned size={18} />
                </span>
                <div className="grow">
                  <strong>{a.label}</strong>
                  <p className="small">{a.address}</p>
                  <p className="muted tiny">{cityLabel(a.city)} · <span className="mono">{a.latitude.toFixed(4)}, {a.longitude.toFixed(4)}</span></p>
                </div>
              </div>
              <div className="row end" style={{ marginTop: 12 }}>
                <button className="btn quiet sm" onClick={() => (action.clear(), setTouched(false), setFormError(""), setEditing({ id: a.id, label: a.label, place: { city: a.city, latitude: a.latitude, longitude: a.longitude, address: a.address } }))}>
                  <Pencil size={14} /> Edit
                </button>
                <button className="btn danger sm" onClick={() => (action.clear(), setRemoving(a))}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      </AsyncBlock>
      {editing && (
        <Modal wide title={editing.id ? "Edit address" : "New address"} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={save} noValidate>
            <Field label="Label" error={touched ? errors.label ?? undefined : undefined}>
              <input maxLength={60} placeholder="e.g. Home" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />
            </Field>
            <LocationPicker defaultOpen addressMaxLength={300} addressError={touched ? errors.address ?? undefined : undefined} pointError={touched ? errors.point ?? undefined : undefined} value={editing.place} onChange={(place) => setEditing({ ...editing, place })} />
            <ActionFeedback error={formError || action.error} />
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn primary" disabled={action.busy}>
                {action.busy ? "Saving…" : "Save address"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {removing && (
        <ConfirmDialog
          title={`Delete “${removing.label}”?`}
          description="Existing bookings keep their address; it just disappears from your saved list."
          danger
          confirmLabel="Delete"
          busy={action.busy}
          error={action.error}
          onConfirm={async () => {
            const ok = !!(await action.run(`/addresses/${removing.id}`, "DELETE"));
            if (ok) toast("Address deleted.");
            return ok;
          }}
          onClose={() => setRemoving(null)}
        />
      )}
    </main>
  );
}
