import { useState, type FormEvent } from "react";
import { LocationPicker } from "../../../components/location/location-picker";
import { Card, ErrorAlert, Field } from "../../../components/ui";
import { useAction } from "../../../hooks/use-action";
import { firstError, focusFirstInvalid, phoneError, pointError, required } from "../../../validation/common";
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
  const [touched, setTouched] = useState(false);
  const errors = {
    name: required(draft.name, "Name", 2, 100),
    relationship: required(draft.relationship, "Relationship", 1, 60),
    phone: phoneError(draft.phone),
    address: required(draft.address, "Address", 5, 500),
    point: pointError(draft.latitude, draft.longitude),
    consent: draft.consentConfirmed ? null : "Confirm permission to save these details.",
  };
  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (firstError(...Object.values(errors))) {
      setError("Please fix the highlighted fields.");
      return focusFirstInvalid(e.currentTarget as HTMLFormElement);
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
      <form className="stack" noValidate onSubmit={submit}>
        <h2>{member ? "Edit family profile" : "Add a family member"}</h2>
        <div className="form-grid">
          <Field label="Full name" error={touched ? errors.name ?? undefined : undefined}>
            <input
              required
              maxLength={100}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </Field>
          <Field label="Relationship" error={touched ? errors.relationship ?? undefined : undefined}>
            <input
              required
              maxLength={60}
              value={draft.relationship}
              placeholder="e.g. Mother"
              onChange={(e) =>
                setDraft({ ...draft, relationship: e.target.value })
              }
            />
          </Field>
        </div>
        <Field label="Phone (optional)" error={touched ? errors.phone ?? undefined : undefined}>
          <input
            type="tel"
            maxLength={30}
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
          />
        </Field>
        <LocationPicker
          addressError={touched ? errors.address ?? undefined : undefined}
          pointError={touched ? errors.point ?? undefined : undefined}
          value={draft}
          onChange={(v) => setDraft({ ...draft, ...v })}
        />
        <label className={"row customer-consent" + (touched && errors.consent ? " invalid-group" : "")}>
          <input
            required
            type="checkbox"
            aria-invalid={!!(touched && errors.consent)}
            checked={draft.consentConfirmed}
            onChange={(e) =>
              setDraft({ ...draft, consentConfirmed: e.target.checked })
            }
          />
          I have permission to save this person's contact and location details.
        </label>
        {touched && errors.consent && <p className="field-error">{errors.consent}</p>}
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
