import { lazy, Suspense, useState } from "react";
import { MapPin, LocateFixed } from "lucide-react";
import type { Location, City } from "../types/api";
import { ErrorBox } from "./ui";
const centers: Record<City, [number, number]> = {
  ISLAMABAD: [33.69, 73.04],
  RAWALPINDI: [33.6, 73.07],
};
const LocationMap = lazy(() => import("./location-map"));
export function LocationPicker({
  value,
  onChange,
}: {
  value: Location;
  onChange: (v: Location) => void;
}) {
  const [open, setOpen] = useState(false),
    [error, setError] = useState("");
  const update = (changes: Partial<Location>) =>
    onChange({ ...value, ...changes, addressId: undefined });
  function locate() {
    if (!navigator.geolocation) {
      setError("Location is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        update({ latitude: p.coords.latitude, longitude: p.coords.longitude });
        setError("");
      },
      () =>
        setError(
          "Could not access location. Enter coordinates or select a map pin.",
        ),
    );
  }
  return (
    <div className="stack">
      <label>
        City
        <select
          value={value.city}
          onChange={(e) => {
            const city = e.target.value as City;
            update({
              city,
              latitude: centers[city][0],
              longitude: centers[city][1],
            });
          }}
        >
          <option value="ISLAMABAD">Islamabad</option>
          <option value="RAWALPINDI">Rawalpindi</option>
        </select>
      </label>
      <label>
        Service address
        <input
          value={value.address}
          onChange={(e) => update({ address: e.target.value })}
          placeholder="House, street, sector"
          maxLength={500}
        />
      </label>
      <div className="row wrap">
        <button
          type="button"
          className="btn ghost"
          onClick={() => setOpen(!open)}
        >
          <MapPin size={16} />
          {open ? "Hide map" : "Pin on map"}
        </button>
        <button type="button" className="btn ghost" onClick={locate}>
          <LocateFixed size={16} /> Use my location
        </button>
      </div>
      {open &&
        (Number.isFinite(value.latitude) &&
        Number.isFinite(value.longitude) &&
        Math.abs(value.latitude) <= 85 &&
        Math.abs(value.longitude) <= 180 ? (
          <Suspense fallback={<p className="muted">Loading map…</p>}>
            <LocationMap
              latitude={value.latitude}
              longitude={value.longitude}
              onPick={(latitude, longitude) => update({ latitude, longitude })}
            />
          </Suspense>
        ) : (
          <ErrorBox message="Enter valid coordinates to open the map." />
        ))}
      <div className="grid2">
        <label>
          Latitude
          <input
            type="number"
            step="any"
            min={-90}
            max={90}
            value={value.latitude}
            onChange={(e) => update({ latitude: e.target.valueAsNumber })}
          />
        </label>
        <label>
          Longitude
          <input
            type="number"
            step="any"
            min={-180}
            max={180}
            value={value.longitude}
            onChange={(e) => update({ longitude: e.target.valueAsNumber })}
          />
        </label>
      </div>
      <small className="muted">
        Choose the recipient’s exact location. Coordinates work even if map
        tiles are unavailable.
      </small>
      <ErrorBox message={error} />
    </div>
  );
}
