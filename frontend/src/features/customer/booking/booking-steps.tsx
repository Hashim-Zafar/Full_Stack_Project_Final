import { HeartHandshake, ImagePlus, UserRound, X } from "lucide-react";
import type { FamilyMember } from "../customer-types";
import { useState } from "react";
import type { BookingDraft, BookingErrors } from "./booking-draft";
import { Alert, Field } from "../../../components/ui";
import { SavedPlacePicker } from "../../../components/location/saved-place-picker";
import { DOCUMENT_MAX_BYTES, PHOTO_ACCEPT } from "../../../constants/documents";
import { WhenFields } from "../discover/when-fields";


type P = { draft: BookingDraft; errors: Partial<BookingErrors>; set: (p: Partial<BookingDraft>) => void; userName: string; userPhone: string; family: FamilyMember[] };

export function RecipientStep({ draft, set, errors, userName, userPhone, family }: P) {
  return (
    <div className="stack">
      <div className="choice-cards">
        <button type="button" className="choice-card" aria-pressed={draft.forSelf} onClick={() => set({ forSelf: true, familyMemberId: undefined, recipientName: userName, recipientPhone: userPhone })}>
          <span className="choice-icon">
            <UserRound size={20} />
          </span>
          <strong>For me</strong>
          <small>The provider will contact you directly.</small>
        </button>
        <button type="button" className="choice-card" aria-pressed={!draft.forSelf} onClick={() => set({ forSelf: false, familyMemberId: undefined, recipientName: "", recipientPhone: "" })}>
          <span className="choice-icon">
            <HeartHandshake size={20} />
          </span>
          <strong>For someone else</strong>
          <small>Book for a parent, relative or tenant at their address.</small>
        </button>
      </div>
      {!draft.forSelf && <Field label="Saved family member">
        <select value={draft.familyMemberId || ""} onChange={(e) => {
          const f = family.find((m) => m.id === e.target.value);
          set(f ? { familyMemberId: f.id, recipientName: f.name, recipientPhone: f.phone ?? "", place: { city: f.city, address: f.address, latitude: f.latitude, longitude: f.longitude } } : { familyMemberId: undefined });
        }}>
          <option value="">Enter details manually</option>
          {family.map((f) => <option key={f.id} value={f.id}>{f.name} · {f.relationship}</option>)}
        </select>
      </Field>}
      <div className="form-grid">
        <Field label={draft.forSelf ? "Your name" : "Recipient’s name"} error={errors.recipientName ?? undefined}>
          <input readOnly={!!draft.familyMemberId} value={draft.recipientName} maxLength={100} onChange={(e) => set({ recipientName: e.target.value })} />
        </Field>
        <Field label="Contact phone" error={errors.recipientPhone ?? undefined} hint="Optional, but helps the provider find the place.">
          <input readOnly={!!draft.familyMemberId} type="tel" value={draft.recipientPhone} maxLength={30} placeholder="0300-0000000" onChange={(e) => set({ recipientPhone: e.target.value })} />
        </Field>
      </div>
    </div>
  );
}

export function PlaceStep({ draft, set, errors }: P) {
  return (
    <div className="stack">
      <SavedPlacePicker value={draft.place} onChange={(place) => set({ place })} addressLabel="Service address" addressError={errors.address ?? undefined} pointError={errors.point ?? undefined} />
      {!draft.place.addressId && (
        <div className="stack-sm">
          <label className="check">
            <input type="checkbox" checked={draft.saveAddress} onChange={(e) => set({ saveAddress: e.target.checked })} />
            <span>Save this address for next time</span>
          </label>
          {draft.saveAddress && (
            <Field label="Label" error={errors.addressLabel ?? undefined}>
              <input maxLength={60} placeholder="e.g. Parents’ home" value={draft.addressLabel} onChange={(e) => set({ addressLabel: e.target.value })} />
            </Field>
          )}
        </div>
      )}
    </div>
  );
}

export function ProblemStep({ draft, set, errors }: P) {
  const [photoError, setPhotoError] = useState("");
  return (
    <div className="stack">
      <Field label="What’s the problem?" error={errors.description ?? undefined} hint={`${draft.description.trim().length}/2000 · at least 10 characters`}>
        <textarea maxLength={2000} placeholder="e.g. Kitchen tap leaking under the sink since this morning" value={draft.description} onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <div className="stack-sm">
        <span className="small strong">When do you need help?</span>
        <WhenFields value={draft} onChange={(p) => set(p)} error={errors.schedule} />
      </div>
      <div className="stack-sm">
        <span className="small strong">Photos (optional)</span>
        <div className="row wrap">
          {draft.photos.map((f, i) => (
            <span key={i} className="pill">
              {f.name}
              <button type="button" className="icon-btn" style={{ width: 22, height: 22 }} aria-label={`Remove ${f.name}`} onClick={() => set({ photos: draft.photos.filter((_, n) => n !== i) })}>
                <X size={12} />
              </button>
            </span>
          ))}
          {draft.photos.length < 5 && (
            <label className="btn ghost sm">
              <ImagePlus size={15} /> Add photo
              <input
                type="file"
                className="sr-only"
                accept={PHOTO_ACCEPT}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f && (!PHOTO_ACCEPT.split(",").includes(f.type) || f.size === 0 || f.size > DOCUMENT_MAX_BYTES)) {
                    setPhotoError("Choose a non-empty JPEG, PNG or WebP photo, up to 5 MB.");
                  } else if (f) {
                    setPhotoError("");
                    set({ photos: [...draft.photos, f] });
                  }
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        {photoError && <Alert kind="warn">{photoError}</Alert>}
        <Alert kind="info">Photos upload after the request is created. JPEG, PNG or WebP.</Alert>
      </div>
    </div>
  );
}
