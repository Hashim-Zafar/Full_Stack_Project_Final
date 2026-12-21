import { useState } from "react";
import { Save } from "lucide-react";
import type { Place, ProviderProfile } from "../../../types";
import { ActionFeedback, Card, CardHead } from "../../../components/ui";
import { LocationPicker } from "../../../components/location/location-picker";
import { useAction } from "../../../hooks/use-action";
import { cityCenter } from "../../../constants/places";
import { pointError } from "../../../validation/common";
import { useProvider } from "../provider-context";

/** Base location used for distance and service-radius checks. */
export function LocationTab() {
  const { profile, setProfile } = useProvider();
  const action = useAction();
  const city = profile.city ?? "ISLAMABAD";
  const [lat, lng] = cityCenter(city);
  const [touched, setTouched] = useState(false);
  const [place, setPlace] = useState<Place>({ city, latitude: profile.latitude ?? lat, longitude: profile.longitude ?? lng, address: profile.businessAddress ?? "" });
  return (
    <Card>
      <CardHead title="Base location" description="Customers within your service radius of this point can find you." />
      <div className="stack">
        <LocationPicker defaultOpen showAddress={false} pointError={touched ? pointError(place.latitude, place.longitude) ?? undefined : undefined} value={place} onChange={setPlace} />
        <ActionFeedback error={action.error} success={action.success} />
        <div className="form-actions">
          <button
            className="btn primary"
            disabled={action.busy}
            onClick={async () => {
              setTouched(true);
              if (pointError(place.latitude, place.longitude)) return;
              const saved = await action.run<ProviderProfile>("/providers/me", "PATCH", { city: place.city, latitude: place.latitude, longitude: place.longitude }, "Location saved.");
              if (saved) setProfile({ ...profile, ...saved });
            }}
          >
            <Save size={16} /> Save location
          </button>
        </div>
      </div>
    </Card>
  );
}
