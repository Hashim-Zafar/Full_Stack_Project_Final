import { Field } from "../../../components/ui";
import { LocationPicker } from "../../../components/location/location-picker";
import { err, type StepProps } from "./step-props";

export function LocationStep({ draft, set, errors }: StepProps) {
  return (
    <div className="stack">
      <LocationPicker
        defaultOpen
        addressLabel="Business address"
        addressPlaceholder="Workshop or base address"
        value={{ city: draft.city, latitude: draft.latitude, longitude: draft.longitude, address: draft.businessAddress }}
        onChange={(p) => set({ city: p.city, latitude: p.latitude, longitude: p.longitude, businessAddress: p.address })}
      />
      {err(errors, "businessAddress") && <span className="field-error">{errors.businessAddress}</span>}
      {err(errors, "point") && <span className="field-error">{errors.point}</span>}
      <Field label={`Service radius: ${draft.serviceRadiusKm} km`} error={err(errors, "serviceRadiusKm")} hint="Customers further away than this will not see you.">
        <input type="range" min={1} max={50} step={1} value={draft.serviceRadiusKm} onChange={(e) => set({ serviceRadiusKm: e.target.valueAsNumber })} />
      </Field>
    </div>
  );
}
