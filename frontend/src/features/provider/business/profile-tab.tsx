import { useState } from "react";
import { Save } from "lucide-react";
import type { ProviderProfile } from "../../../types";
import { ActionFeedback, Card, CardHead, Field } from "../../../components/ui";
import { useAction } from "../../../hooks/use-action";
import { required } from "../../../validation/common";
import { useProvider } from "../provider-context";

export function ProfileTab() {
  const { profile, setProfile } = useProvider();
  const action = useAction();
  const [description, setDescription] = useState(profile.description);
  const [experienceYears, setExperience] = useState(profile.experienceYears);
  const [serviceRadiusKm, setRadius] = useState(profile.serviceRadiusKm);
  const [local, setLocal] = useState("");
  return (
    <Card>
      <CardHead title="Public profile" description="Shown to customers on your provider page." />
      <form
        className="stack"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const problem = required(description, "Description", 10, 2000) || (experienceYears >= 0 && experienceYears <= 70 ? null : "Experience must be 0–70 years.");
          if (problem) return setLocal(problem);
          setLocal("");
          const saved = await action.run<ProviderProfile>("/providers/me", "PATCH", { description: description.trim(), experienceYears, serviceRadiusKm }, "Profile saved.");
          if (saved) setProfile({ ...profile, ...saved });
        }}
      >
        <Field label="About your service" hint={`${description.trim().length}/2000`}>
          <textarea maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="form-grid">
          <Field label="Years of experience">
            <input type="number" min={0} max={70} value={experienceYears} onChange={(e) => setExperience(e.target.valueAsNumber || 0)} />
          </Field>
          <Field label={`Service radius: ${serviceRadiusKm} km`} hint="How far you travel from your base.">
            <input type="range" min={1} max={50} value={serviceRadiusKm} onChange={(e) => setRadius(e.target.valueAsNumber)} />
          </Field>
        </div>
        <ActionFeedback error={local || action.error} success={action.success} />
        <div className="form-actions">
          <button className="btn primary" disabled={action.busy}>
            <Save size={16} /> Save profile
          </button>
        </div>
      </form>
    </Card>
  );
}
