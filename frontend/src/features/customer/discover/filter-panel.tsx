import { SlidersHorizontal } from "lucide-react";
import type { CatalogService, Category, SearchFilters } from "../../../types";
import { Field, MoneyInput, Switch } from "../../../components/ui";
import { SavedPlacePicker } from "../../../components/location/saved-place-picker";
import { LocationPicker } from "../../../components/location/location-picker";
import { WhenFields } from "./when-fields";
import { scheduleError } from "./search-state";

/** Left-hand discovery filters. Every control maps to a real API parameter. */
export function FilterPanel({
  filters,
  patch,
  services,
  categories,
  signedInCustomer,
  onReset,
}: {
  filters: SearchFilters;
  patch: (p: Partial<SearchFilters>) => void;
  services: CatalogService[];
  categories: Category[];
  signedInCustomer: boolean;
  onReset: () => void;
}) {
  const place = { city: filters.city, latitude: filters.latitude, longitude: filters.longitude, address: filters.address, addressId: filters.addressId };
  const Picker = signedInCustomer ? SavedPlacePicker : LocationPicker;
  return (
    <div className="filters stack">
      <div className="row spread">
        <strong className="row">
          <SlidersHorizontal size={16} /> Filters
        </strong>
        <button type="button" className="link-btn small" onClick={onReset}>
          Reset
        </button>
      </div>
      <Field label="Service">
        <select value={filters.serviceId} onChange={(e) => patch({ serviceId: e.target.value })}>
          <option value="">All services</option>
          {categories.map((c) => (
            <optgroup key={c.id} label={c.name}>
              {services
                .filter((s) => s.categoryId === c.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </Field>
      {!filters.serviceId && (
        <Field label="Category">
          <select value={filters.categoryId} onChange={(e) => patch({ categoryId: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <div className="stack-sm">
        <span className="small strong">When</span>
        <WhenFields allowAny value={filters} onChange={patch} error={scheduleError(filters)} />
      </div>
      <details className="filter-group" open>
        <summary>Your location</summary>
        <Picker value={place} onChange={(p) => patch({ ...p })} addressLabel="Area or address (optional)" />
      </details>
      <Field label={`Max distance: ${filters.maxDistanceKm ? filters.maxDistanceKm + " km" : "any"}`}>
        <input type="range" min={0} max={50} step={1} value={filters.maxDistanceKm || 0} onChange={(e) => patch({ maxDistanceKm: e.target.value === "0" ? "" : e.target.value })} />
      </Field>
      <Field label="Minimum rating">
        <select value={filters.minRating} onChange={(e) => patch({ minRating: e.target.value })}>
          <option value="">Any rating</option>
          {[4.5, 4, 3.5, 3].map((r) => (
            <option key={r} value={r}>
              {r}+ stars
            </option>
          ))}
        </select>
      </Field>
      <Field label="Budget (inspection + starting price)" hint="Leave empty for no limit.">
        <MoneyInput placeholder="e.g. 2000" value={filters.budget ? Math.round(Number(filters.budget) * 100) : null} onChange={(m) => patch({ budget: m === null ? "" : String(m / 100) })} />
      </Field>
      <Switch checked={filters.onlineOnly} onChange={(onlineOnly) => patch({ onlineOnly })} label="Online now only" />
    </div>
  );
}
