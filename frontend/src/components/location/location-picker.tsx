import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import type { City, Place } from "../../types";
import { CITIES, cityCenter } from "../../constants/places";
import { Alert, Field } from "../ui";
import { reverseGeocode } from "./reverse-geocode";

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
  addressError,
  pointError,
  addressMaxLength = 500,
}: {
  value: Place;
  onChange: (v: Place) => void;
  addressLabel?: string;
  addressPlaceholder?: string;
  showAddress?: boolean;
  defaultOpen?: boolean;
  addressError?: string;
  pointError?: string;
  addressMaxLength?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const revision = useRef(0);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  useEffect(() => () => { revision.current += 1; }, []);
  const update = (changes: Partial<Place>) => {
    revision.current += 1;
    setLocating(false);
    setError("");
    onChange({ ...value, ...changes, addressId: undefined });
  };

  function locate() {
    if (!navigator.geolocation) return setError("Your browser does not support location access.");
    const request = ++revision.current;
    const start = value;
    const unchanged = () => {
      const p = latest.current.value;
      return request === revision.current && p.city === start.city && p.address === start.address &&
        Object.is(p.latitude, start.latitude) && Object.is(p.longitude, start.longitude) && p.addressId === start.addressId;
    };
    setError("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        if (!unchanged()) { if (request === revision.current) setLocating(false); return; }
        const latitude = +p.coords.latitude.toFixed(6);
        const longitude = +p.coords.longitude.toFixed(6);
        let changes: Partial<Place> = { latitude, longitude };
        let warning = "";
        if (showAddress) {
          try {
            const result = await reverseGeocode(latitude, longitude);
            changes = { ...changes, address: result.address.slice(0, addressMaxLength), ...(result.city ? { city: result.city } : {}) };
            if (!result.city) warning = "Address found. Confirm the selected city and address before continuing.";
          } catch {
            changes.address = "";
            warning = "Location found, but the address lookup failed. Enter the service address manually.";
          }
        }
        if (unchanged()) {
          latest.current.onChange({ ...latest.current.value, ...changes, addressId: undefined });
          setError(warning);
        }
        if (request === revision.current) setLocating(false);
      },
      () => {
        if (request !== revision.current) return;
        setError("Could not access your location. Allow location permission, drop a pin or type coordinates.");
        setLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true },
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
          <Field label={addressLabel} error={addressError}>
            <input value={value.address} maxLength={addressMaxLength} placeholder={addressPlaceholder} onChange={(e) => update({ address: e.target.value })} />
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
      <details className="coords" open={pointError ? true : undefined}>
        <summary className="muted small">Enter coordinates manually</summary>
        <div className="form-grid" style={{ marginTop: 10 }}>
          <Field label="Latitude" error={pointError && (!Number.isFinite(value.latitude) || Math.abs(value.latitude) > 90) ? pointError : undefined}>
            <input type="number" step="any" min={-90} max={90} value={Number.isFinite(value.latitude) ? value.latitude : ""} onChange={(e) => update({ latitude: e.target.valueAsNumber })} />
          </Field>
          <Field label="Longitude" error={pointError && (!Number.isFinite(value.longitude) || Math.abs(value.longitude) > 180) ? pointError : undefined}>
            <input type="number" step="any" min={-180} max={180} value={Number.isFinite(value.longitude) ? value.longitude : ""} onChange={(e) => update({ longitude: e.target.valueAsNumber })} />
          </Field>
        </div>
      </details>
      {showAddress && <p className="muted tiny">Use my location sends coordinates to the address lookup service (Photon / OpenStreetMap). Check the returned address before saving.</p>}
      {error && <Alert kind="warn">{error}</Alert>}
    </div>
  );
}

export { validPoint };
