import { HeartHandshake, ImagePlus, UserRound, X } from "lucide-react";
import type { BookingDraft } from "./booking-draft";
import { Alert, Field } from "../../../components/ui";
import { SavedPlacePicker } from "../../../components/location/saved-place-picker";
import { PHOTO_ACCEPT } from "../../../constants/documents";
import { WhenFields } from "../discover/when-fields";
import { scheduleError } from "../discover/search-state";

type P = { draft: BookingDraft; set: (p: Partial<BookingDraft>) => void; userName: string; userPhone: string };

export function RecipientStep({ draft, set, userName, userPhone }: P) {
  return (
    <div className="stack">
      <div className="choice-cards">
        <button type="button" className="choice-card" aria-pressed={draft.forSelf} onClick={() => set({ forSelf: true, recipientName: userName, recipientPhone: userPhone })}>
          <span className="choice-icon">
            <UserRound size={20} />
          </span>
          <strong>For me</strong>
          <small>The provider will contact you directly.</small>
        </button>
        <button type="button" className="choice-card" aria-pressed={!draft.forSelf} onClick={() => set({ forSelf: false, recipientName: "", recipientPhone: "" })}>
          <span className="choice-icon">
            <HeartHandshake size={20} />
          </span>
          <strong>For someone else</strong>
          <small>Book for a parent, relative or tenant at their address.</small>
        </button>
      </div>
      <div className="form-grid">
        <Field label={draft.forSelf ? "Your name" : "Recipient’s name"}>
          <input value={draft.recipientName} maxLength={100} onChange={(e) => set({ recipientName: e.target.value })} />
        </Field>
        <Field label="Contact phone" hint="Optional, but helps the provider find the place.">
          <input type="tel" value={draft.recipientPhone} maxLength={30} placeholder="0300-0000000" onChange={(e) => set({ recipientPhone: e.target.value })} />
        </Field>
      </div>
    </div>
  );
}

export function PlaceStep({ draft, set }: P) {
  return (
    <div className="stack">
      <SavedPlacePicker value={draft.place} onChange={(place) => set({ place })} addressLabel="Service address" />
      {!draft.place.addressId && (
        <div className="stack-sm">
          <label className="check">
            <input type="checkbox" checked={draft.saveAddress} onChange={(e) => set({ saveAddress: e.target.checked })} />
            <span>Save this address for next time</span>
          </label>
          {draft.saveAddress && (
            <Field label="Label">
              <input maxLength={60} placeholder="e.g. Parents’ home" value={draft.addressLabel} onChange={(e) => set({ addressLabel: e.target.value })} />
            </Field>
          )}
        </div>
      )}
    </div>
  );
}

export function ProblemStep({ draft, set }: P) {
  return (
    <div className="stack">
      <Field label="What’s the problem?" hint={`${draft.description.trim().length}/2000 · at least 10 characters`}>
        <textarea maxLength={2000} placeholder="e.g. Kitchen tap leaking under the sink since this morning" value={draft.description} onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <div className="stack-sm">
        <span className="small strong">When do you need help?</span>
        <WhenFields value={draft} onChange={(p) => set(p)} error={scheduleError(draft)} />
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
                  if (f) set({ photos: [...draft.photos, f] });
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        <Alert kind="info">Photos upload after the request is created. JPEG, PNG or WebP.</Alert>
      </div>
    </div>
  );
}
