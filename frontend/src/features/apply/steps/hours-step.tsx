import { HoursEditor } from "../../../components/schedule/hours-editor";
import { err, type StepProps } from "./step-props";

export function HoursStep({ draft, set, errors }: StepProps) {
  return (
    <div className="stack">
      <p className="muted small">Pakistan time. Scheduled bookings are only offered inside these hours. You can change them later.</p>
      <div className={err(errors, "hours") ? "invalid-group" : undefined}><HoursEditor value={draft.workingHours} onChange={(workingHours) => set({ workingHours })} /></div>
      {err(errors, "hours") && <span className="field-error">{errors.hours}</span>}
    </div>
  );
}
