import { Bookmark } from "lucide-react";
import type { Address, Place } from "../../types";
import { useAllPages } from "../../hooks/use-all-pages";
import { LocationPicker } from "./location-picker";

/** Customer location chooser: pick a saved address or enter a new place. */
export function SavedPlacePicker({ value, onChange, addressLabel, addressError, pointError }: { value: Place; onChange: (v: Place) => void; addressLabel?: string; addressError?: string; pointError?: string }) {
  const saved = useAllPages<Address>("/addresses");
  return (
    <div className="stack">
      {saved.data.length > 0 && (
        <div className="chips" role="group" aria-label="Saved addresses">
          {saved.data.map((a) => (
            <button
              type="button"
              key={a.id}
              className="chip-toggle"
              aria-pressed={value.addressId === a.id}
              onClick={() => onChange({ city: a.city, address: a.address, latitude: a.latitude, longitude: a.longitude, addressId: a.id })}
            >
              <Bookmark size={14} /> {a.label}
            </button>
          ))}
        </div>
      )}
      {saved.error && <span className="muted small">Saved addresses unavailable: {saved.error}</span>}
      <LocationPicker value={value} onChange={onChange} addressLabel={addressLabel} addressError={addressError} pointError={pointError} />
    </div>
  );
}
