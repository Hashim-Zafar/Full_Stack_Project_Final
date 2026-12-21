import { User, Users } from "lucide-react";
import { Field } from "../../../components/ui";
import type { BusinessType } from "../../../types";
import { err, type StepProps } from "./step-props";

const TYPES: { value: BusinessType; title: string; text: string; icon: typeof User }[] = [
  { value: "INDEPENDENT", title: "Independent professional", text: "You do the work yourself and take one job at a time.", icon: User },
  { value: "TEAM", title: "Team business", text: "You manage employees who can take jobs in parallel.", icon: Users },
];

export function BusinessStep({ draft, set, errors }: StepProps) {
  return (
    <div className="stack">
      <fieldset>
        <legend>How do you work?</legend>
        <div className="choice-cards">
          {TYPES.map(({ value, title, text, icon: Icon }) => (
            <button type="button" key={value} className="choice-card" aria-pressed={draft.businessType === value} onClick={() => set({ businessType: value })}>
              <span className="choice-icon">
                <Icon size={20} />
              </span>
              <strong>{title}</strong>
              <small>{text}</small>
            </button>
          ))}
        </div>
      </fieldset>
      {draft.businessType === "TEAM" && (
        <Field label="Business name" error={err(errors, "businessName")} hint="Shown to customers on your profile.">
          <input maxLength={100} value={draft.businessName} onChange={(e) => set({ businessName: e.target.value })} />
        </Field>
      )}
      <Field label="About your service" error={err(errors, "description")} hint={`${draft.description.trim().length}/2000 · at least 10 characters`}>
        <textarea maxLength={2000} value={draft.description} placeholder="What you fix, areas you cover, tools and approach…" onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <Field label="Years of experience" error={err(errors, "experienceYears")}>
        <input type="number" min={0} max={70} value={Number.isFinite(draft.experienceYears) ? draft.experienceYears : ""} onChange={(e) => set({ experienceYears: e.target.valueAsNumber })} />
      </Field>
    </div>
  );
}
