import { useState, type FormEvent } from "react";
import { LocationPicker } from "../../../components/location/location-picker";
import { Card, ErrorAlert } from "../../../components/ui";
import { useAction } from "../../../hooks/use-action";
import type { FamilyInput, FamilyMember } from "../customer-types";
export function FamilyForm({
  member,
  onClose,
  onSaved,
}: {
  member?: FamilyMember;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<FamilyInput>({
    name: member?.name || "",
    relationship: member?.relationship || "",
    phone: member?.phone || "",
    city: member?.city || "ISLAMABAD",
    address: member?.address || "",
    latitude: member?.latitude ?? 33.69,
    longitude: member?.longitude ?? 73.04,
    consentConfirmed: false,
  });
  const [error, setError] = useState("");
  const mutation = useAction({ onSuccess: onSaved });
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      draft.name.trim().length < 2 ||
      !draft.relationship.trim() ||
      draft.address.trim().length < 5 ||
      !Number.isFinite(draft.latitude) ||
      Math.abs(draft.latitude) > 90 ||
      !Number.isFinite(draft.longitude) ||
      Math.abs(draft.longitude) > 180 ||
      !draft.consentConfirmed
    ) {
      setError(
        "Check the name, relationship, address, coordinates and permission checkbox.",
      );
      return;
    }
    setError("");
    const {
      name,
      relationship,
      phone,
      city,
      address,
      latitude,
      longitude,
      consentConfirmed,
    } = draft;
    await mutation.run(
      "/customer/family-members" + (member ? "/" + member.id : ""),
      member ? "PUT" : "POST",
      {
        name: name.trim(),
        relationship: relationship.trim(),
        phone: phone.trim() || null,
        city,
        address: address.trim(),
        latitude,
        longitude,
        consentConfirmed,
      },
    );
  }
  return (
    <Card>
      <form className="stack" onSubmit={submit}>
        <h2>{member ? "Edit family profile" : "Add a family member"}</h2>
        <div className="form-grid">
          <label>
            Full name
            <input
              required
              maxLength={100}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          <label>
            Relationship
            <input
              required
              maxLength={60}
              value={draft.relationship}
              placeholder="e.g. Mother"
              onChange={(e) =>
                setDraft({ ...draft, relationship: e.target.value })
              }
            />
          </label>
        </div>
        <label>
          Phone (optional)
          <input
            type="tel"
            maxLength={30}
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
          />
        </label>
        <LocationPicker
          value={draft}
          onChange={(v) => setDraft({ ...draft, ...v })}
        />
        <label className="row customer-consent">
          <input
            required
            type="checkbox"
            checked={draft.consentConfirmed}
            onChange={(e) =>
              setDraft({ ...draft, consentConfirmed: e.target.checked })
            }
          />
          I have permission to save this person's contact and location details.
        </label>
        <ErrorAlert message={error || mutation.error} />
        <div className="row end">
          <button
            type="button"
            className="btn ghost"
            disabled={mutation.busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="btn primary" disabled={mutation.busy}>
            {mutation.busy ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </Card>
  );
}
