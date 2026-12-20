import { lazy, Suspense, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import type { City, Place } from "../../types";
import { CITIES, cityCenter } from "../../constants/places";
import { Alert, Field } from "../ui";

const LocationMap = lazy(() => import("./location-map"));

const validPoint = (p: { latitude: number; longitude: number }) =>
  Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude) <= 85 && Math.abs(p.longitude) <= 180;

/**
 * City + address + coordinates, with an optional MapLibre pin and browser
 * geolocation. Coordinates can always be typed if map tiles fail to load.
 */
export function LocationPicker({
  value,
  onChange,
  addressLabel = "Address",
  addressPlaceholder = "House, street, sector",
  showAddress = true,
  defaultOpen = false,
}: {
  value: Place;
  onChange: (v: Place) => void;
  addressLabel?: string;
  addressPlaceholder?: string;
  showAddress?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const update = (changes: Partial<Place>) => onChange({ ...value, ...changes, addressId: undefined });

  function locate() {
    if (!navigator.geolocation) return setError("Your browser does not support location access.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        update({ latitude: +p.coords.latitude.toFixed(6), longitude: +p.coords.longitude.toFixed(6) });
        setError("");
        setLocating(false);
      },
      () => {
        setError("Could not access your location. Drop a pin on the map or type coordinates.");
        setLocating(false);
      },
      { timeout: 10000 },
    );
  }

  return (
    <div className="stack">
      <div className="form-grid">
        <Field label="City">
          <select
            value={value.city}
            onChange={(e) => {
              const city = e.target.value as City;
              const [latitude, longitude] = cityCenter(city);
              update({ city, latitude, longitude });
            }}
          >
            {CITIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        {showAddress && (
          <Field label={addressLabel}>
            <input value={value.address} maxLength={500} placeholder={addressPlaceholder} onChange={(e) => update({ address: e.target.value })} />
          </Field>
        )}
      </div>
      <div className="row wrap">
        <button type="button" className="btn ghost sm" onClick={() => setOpen(!open)}>
          <MapPin size={15} /> {open ? "Hide map" : "Pin on map"}
        </button>
        <button type="button" className="btn ghost sm" onClick={locate} disabled={locating}>
          <LocateFixed size={15} /> {locating ? "Locating…" : "Use my location"}
        </button>
        <span className="muted tiny mono">
          {validPoint(value) ? `${value.latitude.toFixed(4)}, ${value.longitude.toFixed(4)}` : "No pin yet"}
        </span>
      </div>
      {open &&
        (validPoint(value) ? (
          <Suspense fallback={<div className="map-box map-loading">Loading map…</div>}>
            <LocationMap latitude={value.latitude} longitude={value.longitude} onPick={(latitude, longitude) => update({ latitude: +latitude.toFixed(6), longitude: +longitude.toFixed(6) })} />
            <span className="muted tiny">Tap the map to move the pin.</span>
          </Suspense>
        ) : (
          <Alert kind="warn">Enter valid coordinates to open the map.</Alert>
        ))}
      <details className="coords">
        <summary className="muted small">Enter coordinates manually</summary>
        <div className="form-grid" style={{ marginTop: 10 }}>
          <Field label="Latitude">
            <input type="number" step="any" min={-90} max={90} value={Number.isFinite(value.latitude) ? value.latitude : ""} onChange={(e) => update({ latitude: e.target.valueAsNumber })} />
          </Field>
          <Field label="Longitude">
            <input type="number" step="any" min={-180} max={180} value={Number.isFinite(value.longitude) ? value.longitude : ""} onChange={(e) => update({ longitude: e.target.valueAsNumber })} />
          </Field>
        </div>
      </details>
      {error && <Alert kind="warn">{error}</Alert>}
    </div>
  );
}

export { validPoint };
