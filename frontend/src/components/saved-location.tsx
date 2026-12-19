import { useResource } from "../api/use-resource";
import type { Address, Location, Page } from "../types/api";
import { LocationPicker } from "./location-picker";
import { ErrorBox } from "./ui";
export function SavedLocation({
  value,
  onChange,
}: {
  value: Location;
  onChange: (v: Location) => void;
}) {
  const addresses = useResource<Page<Address>>("/addresses?limit=100");
  return (
    <div className="stack">
      <ErrorBox message={addresses.error} retry={addresses.reload} />
      <label>
        Saved address
        <select
          value={value.addressId || ""}
          onChange={(e) => {
            const a = addresses.data?.items.find(
              (x) => x.id === e.target.value,
            );
            onChange(
              a
                ? {
                    city: a.city,
                    address: a.address,
                    latitude: a.latitude,
                    longitude: a.longitude,
                    addressId: a.id,
                  }
                : { ...value, addressId: undefined },
            );
          }}
        >
          <option value="">Enter a new location</option>
          {addresses.data?.items.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label} · {a.address}
            </option>
          ))}
        </select>
      </label>
      <LocationPicker value={value} onChange={onChange} />
    </div>
  );
}
